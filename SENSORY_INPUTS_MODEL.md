# DIGI-CAT duyusal girdi modeli ve bilimsel sınırlar

Bu belge, tarayıcı laboratuvarındaki sahne girdilerinin bilişsel ağın duyusal bölgelerine nasıl aktarıldığını açıklar. Buradaki değerler **yazılım simülasyonu girdileridir**; kediler üzerinde yapılmış ölçümler, biyolojik sensör okumaları veya gerçek nöral aktivite kayıtları değildir.

## Şu anki sahne eşlemesi

`site/three-lab.js`, her güncellemede kedi ile sahne hedefleri arasındaki mesafelerden bir `near` nesnesi üretir.

| Girdi | Kodda nasıl üretiliyor? | Bilimsel yorum |
|---|---|---|
| `attention.toy` | Oyuncağa uzaklık kullanılarak `max(0, 1 - toyDistance / 5)` | Görsel dikkat için geometrik yakınlık vekili; görüş hattı hesaplanmaz |
| `attention.food` | Mamaya uzaklık kullanılarak `max(0, 1 - foodDistance / 5)` | Görsel dikkat için geometrik yakınlık vekili; örtülme/engel kontrolü yoktur |
| `attention.owner` | Sahip modeline uzaklık 4 birimden azsa doğrusal yakınlık değeri | Görsel dikkat için yakınlık vekili; görüş hattı veya kişi tanıma kanıtı değil |
| `foodScent` | `max(0, 1 - foodDistance / 6)` | Mesafeye dayalı koku vekili; koku yayılımı veya olfaktör ölçüm modeli değil |
| `sound` | `brainStimuli.sound` kanalından gelirse kullanılır | Mikrofon/ses tanıma sistemi olduğu anlamına gelmez; gerçek ses dalga biçimi veya yön tayini hesaplanmaz |
| `touch` | `brainStimuli.touch` kanalından gelirse kullanılır | Fiziksel dokunma sensörü olduğu anlamına gelmez |
| `balance` | `brainStimuli.balance` kanalından gelirse kullanılır | Vestibüler/proprioseptif ölçüm değildir; denge sistemi için dışarıdan verilen soyut girdidir |

Sahnedeki `novelty` değeri şu anda sabit bir başlangıç değeridir. Bu nedenle bağımsız bir yenilik algılayıcısının ölçümü olarak yorumlanmamalıdır.

## Dönüşüm ve sınırlandırma

`site/scene-sensory-inputs.js` şu işlemleri yapar:

1. Eksik, null, dizi veya nesne olmayan kapsayıcıları güvenli boş nesne olarak ele alır.
2. Yalnızca sonlu sayısal değerleri kabul eder.
3. Her duyusal değeri `[0, 1]` aralığına sıkıştırır.
4. Görsel girdiyi mevcut görsel kanal ile oyuncak, mama ve sahip yakınlık vekillerinin en büyüğü olarak hesaplar.
5. Koku girdisini mevcut koku kanalı ile `foodScent` değerinin en büyüğü olarak hesaplar.
6. Ses, dokunma ve diğer mevcut kanalları korur.

Bu `max` birleştirmesi kanalları toplamaz; en güçlü geçerli girdiyi korur. Böylece birden fazla sahne ipucu tek bir kanalda 1'i aşan değer birikimine neden olmaz.

## Bilişsel ağdaki karşılığı

Tarayıcı laboratuvarı `site/three-lab.js` içinde `../brain/original/cognitive-brain.js` dosyasından `CognitiveCatBrain` sınıfını kullanır. Bu sınıfın duyusal bölgeleri `brain/original/cat-sensory-system.js` içindeki `CatSensorySystem` aracılığıyla güncellenir.

- Görsel kanal hedefi; açlık/yiyecek, oyuncak, dinlenme, sabit yenilik vekili, sahne kaynaklı `stimuli.visual` ve doğrudan görsel girdinin en büyüğüdür.
- İşitsel kanal hedefi, `stimuli.sound` ve doğrudan saklanan ses girdisinin en büyüğüdür.
- Dokunma kanalı hedefi, `stimuli.touch` ve doğrudan saklanan dokunma girdisinin en büyüğüdür.
- Koku kanal hedefi; yiyecek özelliğinin `0.7` katsayılı vekili, `stimuli.smell` ve doğrudan saklanan koku girdisinin en büyüğüdür.
- Denge kanalı hedefi, `stimuli.balance` ve doğrudan saklanan denge girdisinin en büyüğüdür.

`CatSensorySystem.step()`, her kanalı hedefe doğru üstel yumuşatma ile taşır. Güncelleme katsayısı `1 - exp(-dt * 10)` biçiminde hesaplanır; bu, simülasyonun sayısal yumuşatma ayarıdır, biyolojik bir zaman sabiti değildir. `CognitiveCatBrain.stimulate()` ile saklanan doğrudan girdiler ise her `step()` çağrısında `0.6` ile çarpılarak azaltılır. Bunlar iki ayrı mekanizmadır.

Görsel, işitsel, dokunsal, koku ve denge kanal çıktıları sırasıyla `visual_cortex`, `auditory_cortex`, `somatosensory_cortex`, `olfactory_bulb` ve `cerebellum` bölge göstergelerine aktarılır. Bu bire bir eşleme, yazılım arayüzü için seçilmiş kaba bir gösterimdir; gerçek sinir yollarının bire bir anatomik haritası değildir. Özellikle vestibüler bilgi iç kulaktan merkezi sinir sistemine birden fazla yol üzerinden taşınır; beyincik bu ağın önemli bir parçasıdır ancak tek hedefi değildir [6, 7].

## Neler iddia edilmiyor?

- Gerçek kedi görmesi, koklaması, duyması veya dokunması ölçülmüyor.
- Oyuncak/mama/sahip yakınlığı gerçek nesne tanıma ya da kişi tanıma kanıtı değil; model görüş hattını, engelleri veya nesne örtülmesini denetlemiyor.
- Mesafeden türetilen `foodScent`, fiziksel koku konsantrasyonu, hava akımı veya koku reseptörü modeli değil.
- `visual_cortex`, `olfactory_bulb`, `auditory_cortex` ve `somatosensory_cortex` değerleri biyolojik nöron ateşleme oranları veya EEG değildir.
- Bağlantı grafiği gerçek kedi connectome'u veya doğrulanmış sinaptik ağırlıklar değildir.
- Bu prototip bilinç, öznel deneyim veya gerçek hayvanın duygularını ölçtüğünü iddia etmez.

## Test kapsamı

`site/scene-sensory-inputs.test.js` sahne girdisi birleştirmesini, hatalı girdilerin güvenli ele alınmasını, bölgelere aktarımı, doğrudan girdilerin yazılımsal azalmasını ve 100 adımlık duyusal/öğrenme kararlılık senaryosunu test eder. Bu testler kodun belirlenen kurallara uyduğunu gösterir; biyolojik geçerliliği kanıtlamaz.

## Sonraki bilimsel geliştirme

Daha güçlü bir duyusal model için her kanalın kaynak verisi, birimi, kalibrasyon yöntemi ve belirsizliği tanımlanmalıdır. Gerçekçi koku/ses/görsel model iddiası ancak uygun, lisansı doğrulanmış veri ve açık doğrulama deneyleri eklendikten sonra değerlendirilebilir. Şimdilik mevcut yakınlık girdileri açıkça **proxy / vekil değişken** olarak tutulur.


## Bilimsel dayanak ve kaynak izlenebilirliği

Aşağıdaki kaynaklar, duyusal sistemlerin kedilerdeki biyolojik varlığı ve genel işlevleri için dayanak sağlar. Kaynaklar, bu simülatörün sayısal girdilerini kalibre etmez; yazılımdaki 0–1 aralığı, mesafe eşikleri, 0.7 katsayısı ve üstel yumuşatma sabiti araştırmalardan alınmış kedi parametreleri değildir.

| Kanal | Biyolojik dayanak | DIGI-CAT eşlemesinin sınırı |
|---|---|---|
| Görme | Kedilerde görsel korteks ve görsel işlemleme doğrudan nörofizyolojik çalışmalarla incelenmiştir [1]. | Sahne girdisi kamera/görüntü analizi yapmaz; nesneye uzaklığı görsel dikkat vekili sayar. |
| İşitme | Kedi işitsel korteksinde basit, karmaşık ve doğal seslere verilen nöral yanıtlar araştırılmıştır [2]. | sound girdisi gerçek ses örneği, frekans analizi veya işitsel korteks kaydı değildir. |
| Dokunma | Kedinin somatosensoriyel korteksi ve çokduyulu kortikal alanları üzerine kediye özgü çalışmalar vardır [3]. | touch yalnızca yazılıma verilen soyut bir sayıdır; deri reseptörü, bıyık veya basınç sensörü modellenmez. |
| Koku | Kedilerde ana koku sistemi, olfaktör epitel, olfaktör bulbus ve vomeronazal sistem tanımlanmıştır [4, 5]. | foodScent, mama mesafesinden türetilir; molekül, konsantrasyon, hava akımı veya koku reseptörü hesabı değildir. |
| Denge | Kedinin vestibüler sistemi iç kulak ve merkezi sinir sistemi bileşenleriyle denge ve duruşa katkı verir; vestibüler yollar beyinciğe de ulaşır [6, 7]. | balance gerçek vestibüler ölçüm değildir. Değerin cerebellum göstergesine aktarılması, çok bileşenli anatominin basitleştirilmiş yazılım temsilidir. |

### Kaynakça

1. Belkacemi, Y. Y. ve diğerleri (2025). Distinct Neural Mechanisms of Visual and Sound Adaptation in the Cat Visual Cortex. European Journal of Neuroscience. DOI: https://doi.org/10.1111/ejn.70253. Kedi görsel korteksindeki görsel ve ses uyaranı adaptasyonunu inceler.
2. Carrasco, A. & Lomber, S. G. (2011). Neuronal activation times to simple, complex, and natural sounds in cat primary and nonprimary auditory cortex. Journal of Neurophysiology. DOI: https://doi.org/10.1152/jn.00940.2010. Kedi işitsel korteksinde farklı ses türlerine verilen yanıtları inceler.
3. Do the Different Sensory Areas Within the Cat Anterior Ectosylvian Sulcal Cortex Collectively Represent a Network Multisensory Hub? (2019). PubMed: https://pubmed.ncbi.nlm.nih.gov/31157160/. Kedide görsel, işitsel ve somatosensoriyel kortikal alanları ele alır.
4. Zhang, L. ve diğerleri (2022). Dealing With Stress in Cats: What Is New About the Olfactory Strategy? Frontiers in Veterinary Science. DOI: https://doi.org/10.3389/fvets.2022.928943. Kedinin ana ve yardımcı koku sistemlerini ve koku sinyallerinin davranış bağlamını derler.
5. Alvites, R. ve diğerleri (2023). The Olfactory Bulb in Companion Animals—Anatomy, Physiology, and Clinical Importance. Brain Sciences, 13(5), 713. DOI: https://doi.org/10.3390/brainsci13050713. Evcil hayvanlarda olfaktör bulbus anatomisini ve fizyolojisini gözden geçirir; kediye özgü nicel kanıtların sınırlı olduğunu da belirtir.
6. Rossmeisl, J. H. (2010). Vestibular disease in dogs and cats. Veterinary Clinics of North America: Small Animal Practice, 40(1), 81–100. DOI: https://doi.org/10.1016/j.cvsm.2009.09.007.
7. Feline Vestibular Disorders. Part I: Anatomy and Clinical Signs. (1999). PubMed Central: https://pmc.ncbi.nlm.nih.gov/articles/PMC10822464/. Kedide vestibüler sistem anatomisini ve denge/duruş işlevini açıklar.

Kanıt sınıflandırması: Bu kaynaklar biyolojik sistemlerin varlığı ve işlevleri için kullanılmıştır. Kodun katsayıları ve sahne mesafesi formülleri ise DIGI-CAT tasarım varsayımlarıdır; kaynaklardan ölçülmüş gibi sunulmaz.
