# DIGI-CAT duyusal girdi modeli ve bilimsel sınırlar

Bu belge, tarayıcı laboratuvarındaki sahne girdilerinin bilişsel ağın duyusal bölgelerine nasıl aktarıldığını açıklar. Buradaki değerler **yazılım simülasyonu girdileridir**; kediler üzerinde yapılmış ölçümler, biyolojik sensör okumaları veya gerçek nöral aktivite kayıtları değildir.

## Şu anki sahne eşlemesi

`site/three-lab.js`, her güncellemede kedi ile sahne hedefleri arasındaki mesafelerden bir `near` nesnesi üretir.

| Girdi | Kodda nasıl üretiliyor? | Bilimsel yorum |
|---|---|---|
| `attention.toy` | Oyuncağa uzaklık kullanılarak `max(0, 1 - toyDistance / 5)` | Görünürlük/dikkat için geometrik yakınlık vekili |
| `attention.food` | Mamaya uzaklık kullanılarak `max(0, 1 - foodDistance / 5)` | Görsel dikkat için geometrik yakınlık vekili |
| `attention.owner` | Sahip modeline uzaklık 4 birimden azsa doğrusal yakınlık değeri | Sahne içi yakınlık vekili; kişi tanıma kanıtı değil |
| `foodScent` | `max(0, 1 - foodDistance / 6)` | Mesafeye dayalı koku vekili; koku yayılımı veya olfaktör ölçüm modeli değil |
| `sound` | `brainStimuli.sound` kanalından gelirse kullanılır | Mikrofon/ses tanıma sistemi olduğu anlamına gelmez |
| `touch` | `brainStimuli.touch` kanalından gelirse kullanılır | Fiziksel dokunma sensörü olduğu anlamına gelmez |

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

`brain/advanced/cognitive-brain.js` içindeki `CognitiveCatBrain.propagate` fonksiyonu:

- Görsel korteks vekilini sahne özellikleri, `stimuli.visual` ve saklanan doğrudan görsel girdi arasındaki en büyük değerle günceller.
- Koku sistemi vekilini `food * 0.72`, `stimuli.smell` ve saklanan doğrudan koku girdisinin en büyüğüyle günceller.
- İşitsel ve somatik duyu bölgelerinde önceki bölge etkinliğinin yerel `0.78` katsayılı kalıntısını, mevcut girdileri ve saklanan doğrudan girdileri dikkate alır.
- Bölgeler arası bağlantı katkılarını uygular ve bölge değerlerini `[0, 1]` aralığında sınırlar.
- `stimulate()` ile saklanan doğrudan duyusal girdileri her yayılım adımında `0.72` katsayısıyla azaltır.

Bu katsayılar yazılımın ayarlanabilir dinamikleridir; kedi beyninden ölçülmüş biyolojik sönüm sabitleri değildir. Bölgeler arası bağlantılar, bir doğrudan girdi kaldırıldıktan sonra da kısa süreli etkinlik bırakabilir.

## Neler iddia edilmiyor?

- Gerçek kedi görmesi, koklaması, duyması veya dokunması ölçülmüyor.
- Oyuncak/mama/sahip yakınlığı gerçek nesne tanıma ya da kişi tanıma kanıtı değil.
- Mesafeden türetilen `foodScent`, fiziksel koku konsantrasyonu, hava akımı veya koku reseptörü modeli değil.
- `visual_cortex`, `olfactory_bulb`, `auditory_cortex` ve `somatosensory_cortex` değerleri biyolojik nöron ateşleme oranları veya EEG değildir.
- Bağlantı grafiği gerçek kedi connectome'u veya doğrulanmış sinaptik ağırlıklar değildir.
- Bu prototip bilinç, öznel deneyim veya gerçek hayvanın duygularını ölçtüğünü iddia etmez.

## Test kapsamı

`site/scene-sensory-inputs.test.js` sahne girdisi birleştirmesini, hatalı girdilerin güvenli ele alınmasını, bölgelere aktarımı, doğrudan girdilerin yazılımsal azalmasını ve 100 adımlık duyusal/öğrenme kararlılık senaryosunu test eder. Bu testler kodun belirlenen kurallara uyduğunu gösterir; biyolojik geçerliliği kanıtlamaz.

## Sonraki bilimsel geliştirme

Daha güçlü bir duyusal model için her kanalın kaynak verisi, birimi, kalibrasyon yöntemi ve belirsizliği tanımlanmalıdır. Gerçekçi koku/ses/görsel model iddiası ancak uygun, lisansı doğrulanmış veri ve açık doğrulama deneyleri eklendikten sonra değerlendirilebilir. Şimdilik mevcut yakınlık girdileri açıkça **proxy / vekil değişken** olarak tutulur.
