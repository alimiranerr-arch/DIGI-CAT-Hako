# DIGI-CAT Brain

Bu klasör, beyinle ilgili uygulama kaynaklarının merkezidir.

- `original/cognitive-brain.js`: oyunun kullandığı küçük ve sade başlangıç beyni.
- `advanced/cognitive-brain.js`: önceki gelişmiş tarayıcı beyninin korunmuş sürümü.
- `advanced/brain.py`, `advanced/cognitive_brain.py`, `advanced/neural_brain.py`: Python araştırma/simülasyon beyin modelleri.
- `digicat/` içindeki aynı adlı Python dosyaları yalnızca geriye dönük uyumluluk aktarımıdır; gerçek uygulama burada, `brain/advanced/` altındadır.
- `tests/` içindeki testler proje test düzeniyle uyumlu kalmaları için mevcut konumlarında durur.

Orijinal beyin küçük tutulmuştur: ihtiyaçlara göre karar verir, ödül geri bildirimiyle ağırlıklarını günceller ve sınırlı hafıza tutar. Bu bir prototiptir; biyolojik bir kedi beyninin birebir kopyası değildir.

## Kedi nöron atlası

- `original/cat-neuron-atlas.js` kaynaklı yaklaşık nöron sayılarını ve ölçek dönüşümünü tutar.
- Jardim-Messeder ve arkadaşlarının 2017 çalışması bir evcil kedinin iki beyin yarımküresinde, koku soğancığı hariç toplam **1.215,21 milyon** nöron tahmin etmiştir.
- Aynı tabloda korteks+hipokampus 249.83 milyon, hipokampus ayrı olarak 8.05 milyon, beyincik 942.90 milyon ve diğer beyin bölümleri toplu olarak 22.47 milyon verilmiştir. Korteksin hipokampus hariç değeri bu nedenle 241.78 milyon olarak hesaplanır.
- Bir sanal birim 1 milyon biyolojik nöronu temsil eder. Bunlar tek tek simüle edilen hücreler değildir; sıkıştırılmış popülasyon ölçeğidir.
- Talamus, hipotalamus, bazal gangliyonlar, orta beyin, pons ve omurilik soğanı “diğer beyin” toplamının içinde yer alır; kaynak bunların her biri için ayrı sayı vermez. Koku soğancığı bu örnekte ölçülmemiştir. Bilinmeyen sayılar uydurulmaz.
- Önemli sınır: çalışma yalnızca bir kedi örneğini ölçtüğünden rakamlar her kedi için sabit biyolojik gerçekler değildir.
- Kaynak: Jardim-Messeder et al. (2017), *Frontiers in Neuroanatomy*, Table 1, DOI 10.3389/fnana.2017.00118.

## Part 1 — Hücre türleri

- `original/cat-cell-atlas.js` temel sinir hücresi ve glia türlerini açıklar.
- Uyarıcı, baskılayıcı, duyusal ve motor nöronlar; astrositler, oligodendrositler, mikroglia ve ependim hücreleri tanımlıdır.
- Bu atlas hücre türlerinin biyolojik rollerini belgeler. Her tür için kediye özgü güvenilir toplam hücre sayısı bu projedeki kaynaklarda bulunmadığından sayı uydurulmaz.
- Orijinal beyin bu atlası `snapshot().cellAtlas` alanıyla dışarı sunar. Şimdilik glia hücreleri referans bilgisidir; tek tek biyolojik hücre simülasyonu değildir.

## Part 2 — Beyin bölgeleri

- `original/cat-region-atlas.js` serebral korteksin frontal, parietal, temporal ve oksipital alt bölgeleriyle birlikte talamus, hipotalamus, hipokampus, amigdala, bazal gangliyonlar, beyincik, beyin sapı bölümleri, koku soğancığı ve omuriliği açıklar.
- Her bölge için genel işlev ve ait olduğu sistem tanımlanmıştır.
- Orijinal beyin atlası `snapshot().regionAtlas` alanından sunar.
- Bu bölüm anatomik/işlevsel referanstır. Kediye özgü ayrı hücre sayısı bulunmayan alt bölgelere sayı atanmaz; mevcut toplu nöron sayıları yapay biçimde bölünmez.

## Part 3 — Sinapslar ve bölgesel sinyalleşme

- `original/cat-synapse-network.js` beyin bölgeleri arasında seyrek, yönlü sinyal bağlantıları kurar.
- Modelde 18 bağlantı bulunur: 15 uyarıcı ve 3 baskılayıcı bağlantı.
- Her adımda önceki bölge etkinlikleri bağlantı ağırlıklarıyla birleştirilir; sonuçlar 0–1 aralığında sınırlandırılır ve yumuşak zaman güncellemesiyle ilerler.
- Bu sinyaller davranış puanlarına küçük bir etki yapar; ihtiyaç/ödül karar sistemi korunur.
- `snapshot().synapses` bağlantı sayısını, türlerini ve etkinliklerini raporlar.
- Bu, kedinin gerçek sinapslarının sayısı veya birebir anatomik bağlantı şeması değildir; işlevsel ve küçük bir ağ prototipidir.

## Part 4 — Duyusal sistemler

- `original/cat-sensory-system.js` beş normalize duyusal kanal sunar: görme, işitme, dokunma, koku ve denge/hareket algısı.
- Sinyaller ani sıçramalar yerine zamana yayılan yumuşak güncellemeyle işlenir.
- Kanallar görsel korteks, işitsel korteks, somatosensoriyel korteks, koku soğancığı ve beyincik etkinliklerine bağlanır.
- `stimulate("balance", intensity)` ile denge kanalı da uyarılabilir; mevcut `visual`, `sound`, `touch` ve `smell` uyarıları korunur.
- `snapshot().sensory` kanal etkinliklerini ve giriş sayacını verir.
- Bu katman oyun tarafından sağlanan normalize girdileri işler; gerçek kamera, mikrofon veya biyolojik reseptör verisi üretmez.

## Part 5 — Hafıza, öğrenme ve alışkanlıklar

- `original/cat-memory-system.js` deneyimleri olay anısı olarak tutar; aynı davranışta her karede yeni kayıt açmak yerine kayıtları zamana ve davranış değişimine göre sınırlar.
- Benzer ihtiyaç/çevre durumlarında geçmiş olayları geri çağırır ve seçime küçük bir hatırlama katkısı verir.
- `learn(action, reward)` ödül veya olumsuz geri bildirimle ilgili anıyı işaretler; davranış alışkanlıklarını kademeli güçlendirir veya zayıflatır.
- `consolidateSleep()` kayıtları sınırlar ve alışkanlıkları hafifçe dengeler. Öğrenilen ağırlıklar, anılar ve alışkanlıklar mevcut tarayıcı depolama kaydına yazılır.
- `snapshot().memory` olay sayısını, alışkanlık düzeylerini, son hatırlamayı ve olumlu/olumsuz anı sayılarını sunar.
- Bu, sınırlı ve açıklanabilir bir yazılım hafızasıdır; kedinin gerçek hipokampusunun veya biyolojik öğrenmesinin birebir modeli değildir.

## Part 6 — Duygular ve ihtiyaçlar

- `original/cat-emotion-needs-system.js` korku, stres, merak, güvenlik, rahatlık ve engellenme düzeyleri için yumuşak geçişli bir durum modeli ekler.
- Açlık, susuzluk, enerji, oyun ihtiyacı ve sosyal ihtiyaç da aynı durum çıktısında izlenir; açlık/enerji mevcut oyun durumundan, susuzluk ise mevcut iç homeostaz sayaçlarından beslenir.
- Tehdit, güvenli çevre, yenilik ve engellenmiş hedef gibi çevre ipuçları `near` girdisinden alınabilir. Sağlanmayan ipuçları güvenli varsayılanlarla çalışır.
- Bu sinyaller karar özelliklerine eklenir; `snapshot().emotions` güncel durumu dışarı verir.
- Bunlar oyunun davranışını yönlendiren sayısal vekil değişkenlerdir. Kedinin öznel duygular yaşadığını veya biyolojik hormon/duygu süreçlerinin birebir modellendiğini göstermez.

## Part 7–9 — Hareket, uyku ve homeostaz (birleştirilmiş)

### Hareket ve motor koordinasyon

- `original/cat-motor-system.js` seçilen davranışa, enerjiye, korkuya, strese, dengeye ve engel ipuçlarına göre hareket çıktısı üretir.
- Yürüyüş/hız kademesi, dönüş yönü, denge, koordinasyon ve refleks etiketi (`avoid-obstacle`, `recover-balance`, `freeze-or-retreat`) hesaplanır.
- Çıktı `snapshot().movement` alanındadır. Bu modül 3D modeli kendisi hareket ettirmez; oyun/animasyon katmanının kullanabileceği motor komutları sağlar.

### Uyku ve hafıza pekiştirme

- `original/cat-sleep-system.js` uyanıklık, dinlenme süresi, uyku baskısı ve basitleştirilmiş dinlenme evreleri üretir.
- Dinlenme uzadığında periyodik hafıza pekiştirme tetiklenir; mevcut hafıza sistemi sınırlandırılmış kayıtlarını düzenler.
- Çıktı `snapshot().sleep` alanındadır. Evre isimleri davranış prototipidir; gerçek EEG/REM evresi ölçümü değildir.

### Homeostaz ve hormon benzeri sinyaller

- `original/cat-homeostasis-system.js` hidrasyon, enerji rezervi, günlük ritim ve sıcaklık göstergesini takip eder.
- Kortizol-benzeri, melatonin-benzeri, adrenalin-benzeri ve oreksin-benzeri sayısal sinyaller stres, korku, aktivite, yorgunluk ve ritim ipuçlarından türetilir.
- Bu göstergeler biyolojik hormon ölçümü veya veterinerlik modeli değildir; davranış kararlarına bağlanabilen soyut yazılım sinyalleridir.
- Çıktı `snapshot().homeostasis` alanındadır. Mevcut oyun enerji/açlık durumlarıyla çakışmaması için bu katman ek iç denge göstergeleri tutar.

Üç modül `original/cognitive-brain.js` içinde birlikte çalışır ve ana beyin anlık görüntüsünde `movement`, `sleep` ve `homeostasis` alanlarıyla sunulur.

## Part 10 — Bütünleşik beyin ve ortak çıktı arayüzü

- `original/cognitive-brain.js` tüm atlas, sinaps, duyusal algı, hafıza/öğrenme, ihtiyaç/duygu, hareket, uyku ve homeostaz modüllerinin koordinatörüdür.
- Mevcut uyumluluk korunur: `step(dt, state, near, stimuli)` yalnızca seçilen eylemi (`eat`, `play`, `rest`, `explore`) döndürür.
- Yeni `stepDetailed(dt, state, near, stimuli)` arayüzü aynı adımı çalıştırıp eylem, karar puanları, güven göstergesi, hareket komutu ve tam beyin anlık görüntüsünü tek nesnede sunar.
- `getMotorCommand()` yalnızca en güncel motor çıktısını verir. `snapshot()` sürüm, etkin modül listesi, bölge etkinlikleri, duyular, sinapslar, hafıza, duygular, hareket, uyku ve homeostaz durumunu bir arada sunar.
- Karar güveni, en yüksek ve ikinci en yüksek eylem puanları arasındaki farktan türetilen normalize bir göstergedir; istatistiksel olasılık veya doğruluk garantisi değildir.
- Ana oyunun mevcut `step()` çağrısının dönüş biçimi değiştirilmedi. Yeni ayrıntılı arayüz isteğe bağlıdır; 3D sahne, kedi modeli ve animasyon katmanı beyin çıktılarıyla bağlantı kurar.

## Part 11–20 — Kediye özgü içgüdüler ve ileri davranış sistemleri

- `original/cat-instinct-systems.js` on davranış alanını tek bir modülde toplar: avlanma/takip, bıyık-yakınlık, ses yönelimi, temizlenme, sosyal tanıma/bağ, iletişim sinyalleri, koku ipuçları, uzamsal harita/zıplama hazırlığı, bölge davranışları ve ağrı/tehditten kaçınma.
- `near` girdisinden `prey`, `proximity`, `soundDirection`, `ownerRecognized`, `foodScent`, `mapConfidence`, `pain` gibi normalize oyun ipuçları alınır. Verilmeyen girdiler sıfır/güvenli varsayılanlarla çalışır.
- Sistemler karar puanlarına küçük içgüdü katkıları verir; yakınlık ve tehdit sinyalleri motor engel-kaçınma girdisini de etkiler. Mevcut `step()` dönüşü aynen korunur. Ayrıntılar `snapshot().instincts` içindedir.
- `site/three-lab.js`, oyuncak/mama yakınlığı, sahibin yakınlığı ve oyun içi ses ipuçlarını beyne verir. Beyinden dönen avlanma, ses yönelimi, tehdit ve bakım sinyalleri prosedürel kedinin baş/kulak/kuyruk/bacak animasyonlarına ve isimleri uygun olan GLB rig kemiklerine aktarılır. Prosedürel modelde bıyık çizgileri de bulunur.
- Bu bağlantı gerçek mikrofon/kamera/bıyık sensörü kullanmaz; ses, konum ve tanıma ipuçları mevcut oyun sahnesinden türetilen yaklaşık değerlerdir. GLB animasyonlarının görünmesi modelin kemik adlarına/rig yapısına bağlıdır.
- Bu modüller gerçek bıyık reseptörleri, mikrofon/koku sensörü, biyolojik avlanma devresi veya veteriner ağrı ölçümü değildir; oyunun sağladığı normalize sinyallerle çalışan davranış prototipleridir.

## Part 21–30 — İleri bilişsel davranış sistemleri

- `original/cat-cognition-systems.js` beden farkındalığı, problem çözme, dikkat/odak, uzun süreli hafıza göstergesi, merak, insan hareketi ipuçlarını yorumlama, tercih, beklenti/sürpriz, sosyal gözlemle öğrenme ve dürtü kontrolü alanlarını işler.
- `cognitive-brain.js` bu sinyalleri karar puanlarına küçük katkılar olarak bağlar; `snapshot().cognition` ve `snapshot().systems` üzerinden görünür.
- Uzun süreli hafıza göstergesi mevcut olay hafızasının büyüklüğünden türetilir; ayrı ve sınırsız bir hafıza deposu değildir. Sosyal öğrenme ve insan hareketi girdileri oyun tarafından sağlanmadığında varsayılan/temkinli değerlerle kalır.
- `site/three-lab.js` içindeki beyin paneline canlı bilişsel göstergeler ve o anki odak etiketi eklendi. Böylece işlevsel beyin bölgeleriyle birlikte on bilişsel sinyal de izlenebilir.
- Girdiler sahne konumu, oyuncak/mama yakınlığı, sahip yakınlığı ve mevcut oyun değişkenlerinden türetilen yaklaşık değerlerdir. Bu göstergeler gerçek bilinç, öznel deneyim veya biyolojik zekâ ölçümü değildir.

## Part 31–40 — Dünya algısı, öğrenme ve kişilik

- `original/cat-world-learning-systems.js` on alan ekler: nesne devamlılığı, neden-sonuç ilişkileri, benzer görevlerden genelleme, çevresel dünya modeli, hareket tahmini, sosyal geri bildirim, çoklu duyu birleştirme, belirsizlik yönetimi, alışkanlık gücü ve deneyimle değişen kişilik göstergeleri.
- Görüş alanından çıkan nesneler kısa süreli güven değeriyle takip edilir; nesne kimlikleri ve öğrenilmiş eylem-sonuç eşleşmeleri `snapshot().worldLearning` içinde raporlanır.
- Harita girdileri oyun konumundan, hareket tahmini basitleştirilmiş hedef hızı ipucundan, çoklu duyu birleşimi mevcut oyun duyusal kanallarından beslenir.
- Kişilik profili merak, cesaret, oyunculuk, sosyallik ve temkinlilik göstergelerini içerir. Bu değerler küçük ve yavaş güncellemelerle değişir; gerçek hayvan kişiliği testi değildir.
- Ana beyin bu çıktıları `snapshot().worldLearning` ve `snapshot().personality` alanlarında sunar. 3D laboratuvar paneli dünya modeli, öğrenme sinyalleri ve kişilik göstergelerini canlı gösterir.
- Oyun dışı sosyal öğrenme, gerçek insan jestleri veya gerçek nesne algısı sağlanmadığında bunlar yalnızca mevcut sahneden türetilen yaklaşık girdilerle temsil edilir. Sistem bilinç veya biyolojik öğrenme kanıtı değildir.

## Part 41–50 — Yaşam deneyimi, rutin ve davranış dizileri

- `original/cat-life-experience-systems.js` on yeni davranış göstergesi ekler: uyku sırasında deneyimlerden rüya benzeri kayıt üretimi, zaman algısı, günlük rutin öğrenme, nesne etkileşimleri, iletişim geri bildirimi, güvenli keşif stratejisi, stres toparlanması, kişi/olay bağlamı, davranış zincirleri ve gelişim geçmişi.
- Oyun saati ve eylem geçişleri rutin girdilerini oluşturur. Aynı eylem her karede tekrar sayılmaz; yalnızca rutin olayı değiştiğinde yeni örnek kaydedilir.
- Uyku sırasında son deneyimlerden sınırlı rüya benzeri kayıtlar çıkarılır. Bunlar rüya içeriğinin veya REM uykusunun biyolojik modeli değildir.
- Nesne etkileşimi, oyuncakla temasın başlangıcında sayılır; aynı temasın her karede tekrar tekrar öğrenilmesi engellenir. Sosyal tanışma sayacı da kişi yakınlığının başlangıcında güncellenir.
- Rutinler, kişi bağlamı, nesne etkileşimleri, son deneyimler ve rüya benzeri kayıtlar sınırlı boyutta tutulur. `learn()` ödül kaydı sırasında `localStorage` içine `lifeExperience` olarak yazılır ve sonraki açılışta yüklenir.
- Ana beyin çıktısı `snapshot().lifeExperience` alanındadır. 3D laboratuvarında yaşam deneyimi, rutin, zaman, rüya benzeri kayıt ve gelişim göstergeleri için canlı panel bulunur.
- Saat, kişi, oyuncak, uyku ve sosyal geri bildirim verileri oyun sahnesinden gelen yaklaşık ipuçlarıdır. Sistem gerçek kedi rüyası, bilinç, biyolojik zaman algısı veya klinik davranış değerlendirmesi değildir.

## Projenin kapsamı ve doğrulama durumu

- Parçalar 1–50 kaynak kodda tamamlanmış prototip modülleridir. Gerçek kedi beyninin birebir kopyası, biyolojik sinir ağı veya veterinerlik simülatörü değildir.
- Kaynak modüller JavaScript çalışma ortamında yüklenip çalıştırılarak doğrulandı; mevcut `cognitive-brain.test.js` içindeki 32 testin tamamı geçti (32/32). Ek olarak 2.400 adımlık uzun simülasyon, içgüdüsel/bilişsel/dünya-öğrenme/yaşam-deneyimi sinyallerinin sonlu kalması, `site/three-lab.js` sözdizimi, beyin-animasyon bağlantıları ve canlı biliş/dünya modeli/kişilik/yaşam deneyimi panelleri kontrol edildi.
- Bu ortamda depo klonlanamadığı için yerel `node --test` komutu ve gerçek tarayıcı/WebGL uçtan uca testi çalıştırılamadı. Bu nedenle 32/32 sonucu kaynak kodun test senaryolarının izole JavaScript doğrulamasıdır; gerçek tarayıcı testi yerine geçmez.


## Gerçek kedi anatomisi — Part 1 / Aşama 1

- `original/cat-anatomy-reference.js` kaynak izlemeli anatomik temel kaydıdır ve `snapshot().anatomyReference` alanından erişilir.
- Catlas, 8 yetişkin evcil kedinin 7T MRI verisine dayanan serebral korteks atlasında 71 kortikal alan tanımlar (Stolzberg et al., 2017; DOI: 10.1002/cne.24271). Bu 71 alan tüm beynin toplam bölge sayısı değildir. Kaynak atlasın özgün alan adları, sınırları ve koordinatları henüz projeye aktarılmadığı için bu aşamada uydurma 3D koordinatlar üretilmez.
- Feline beyaz madde DTI atlası, 8 kediden elde edilen görüntülerle korpus kallozum, forniks, singulum, unsinat, korona radiata, kortikospinal yol, inferior/superior longitudinal fasiküller ve beyincik yolları gibi 9 ana yol ailesini tanımlar (Johnson et al., 2020; DOI: 10.3389/fnana.2020.00001). Traktografi makro ölçekteki beyaz madde yollarını gösterir; tek tek aksonları veya sinapsları göstermez.
- Cornell açık veri kaydı: https://ecommons.cornell.edu/handle/1813/58775.2
- Klinik MRI referansı 12 normal kediden alınan 1.5T MRI ve 14 seçilmiş anatomik kesit sunar (Mogicato et al., 2012; DOI: 10.1111/j.1439-0264.2011.01106.x).
- Referans kaydı kaynak örneklem büyüklüklerini, görüntüleme yöntemlerini, DOI/PMID bilgilerini ve veri sınırlarını saklar. Bilinmeyen koordinatlar ve bireysel bağlantılar bilinmiyor olarak kalır.
- Bu ilk aşama gerçek atlas dosyalarının voxel/mesh verisini henüz yüklemez; bilimsel kaynak kaydı ve mevcut beyin snapshot entegrasyonunu tamamlar.


## Part 1 — Aşama 2: CATLAS gerçek etiket tablosu

- `original/catlas-label-atlas.js`, araştırmacıların herkese açık `CerebralSystemsLab/CATLAS` deposundaki `CATLAS.txt` satırlarını kaynak sırasıyla aktarır. Her satırın 1 tabanlı sıra numarası, `CATLAS.nii` hacmindeki karşılık gelen tamsayı voxel etiketidir.
- Mevcut kaynak dosyada 155 etiket satırı bulunur: ilk 9 satır seçilmiş subkortikal/beyincik etiketleridir; sonraki 146 satır sol/sağ hemisferlere ait 73 benzersiz kortikal etiket adına karşılık gelir.
- Bilimsel makalenin özeti 71 kortikal alan bildirirken, güncel depodaki etiket dosyası 73 benzersiz kortikal ad içerir. Bu kaynak sürümü farkı çözümlenmiş gibi gösterilmez; iki sayı da açıkça raporlanır. Etiketler aynen korunur.
- `CognitiveCatBrain.snapshot().catlasLabels` etiket tablosunu sunar. `getCatlasLabel(voxelValue)` voxel etiketini, `findCatlasRegions(query)` adla eşleşen sol/sağ kayıtları döndürür.
- Kaynak NIfTI hacmi: https://github.com/CerebralSystemsLab/CATLAS/blob/main/CATLAS.nii
- Kaynak etiket listesi: https://github.com/CerebralSystemsLab/CATLAS/blob/main/CATLAS.txt
- Bu aşamada NIfTI ikili hacim dosyası DIGI-CAT deposuna kopyalanmadı ve tarayıcıda 3D yüzey/voxel olarak çizilmiyor. Gerçek koordinat ve yüzey üretimi için NIfTI başlığı, voxel matrisi, affine dönüşümü ve etiket hacminin ayrıca okunması gerekir.
- Kaynak: Stolzberg et al. (2017), *Journal of Comparative Neurology*, DOI: 10.1002/cne.24271. BrainGlobe dağıtımı `csl_cat_500um` atlasını 500 µm çözünürlükte sunar; anotasyonlar korteksle sınırlıdır.


## Part 1 — Aşama 3: Tarayıcıda CATLAS NIfTI voxel görünümü

- `site/cat-atlas-viewer.js`, MIT lisanslı `nifti-reader-js` paketini kullanarak kaynak CATLAS NIfTI dosyasını tarayıcıda okur.
- Kaynak dosya ham MRI yoğunluk görüntüsü değil, MRI tabanlı anatomik anotasyon/etiket hacmidir. Renkler etiket değerlerini temsil eder.
- Aşama 3'ün ilk sürümü örneklenmiş etiket voxel noktalarını göstermişti. Aşama 4'te bu görünüm affine koordinatlara ve yüzey geometrisine yükseltildi.
- Kaynak veri: https://github.com/CerebralSystemsLab/CATLAS/blob/main/CATLAS.nii
- Okuyucu: https://github.com/rii-mango/NIFTI-Reader-JS (MIT; NIfTI-1/2)
- Kaynak NIfTI dosyası DIGI-CAT deposuna kopyalanmaz; kullanıcı düğmeye bastığında özgün CATLAS deposundan tarayıcıya indirilir.


## Part 1 — Aşama 4: Anatomik koordinatlar ve seçilebilir 3D yüzeyler

- `site/cat-atlas-viewer.js`, NIfTI başlığının `affine` dönüşümünü kullanarak voxel indislerini anatomik dünya koordinatlarına taşır. Kütüphane qform/sform alanlarından uygun affine matrisini sağlar; NIfTI standardında bu dönüşümler voxel ve dünya koordinatları arasındaki ilişkiyi tanımlar.
- RAS dünya koordinatları Three.js Y-yukarı sahnesine dönüştürülür. Kaynak hacminin koordinat sistemi korunur; yönelim bilgisi ve qform/sform kodları arayüzde gösterilir.
- Etiket hacminden örneklenmiş voxel bloklarının dış yüzleri üçgen geometri olarak çıkarılır. Her yüzey CATLAS voxel etiketiyle ilişkilidir; açılır listeden seçim veya 3D yüzeye tıklama tek etiketi vurgular.
- Yüksek çözünürlüklü hacimlerde örnekleme adımı otomatik büyütülerek yüzey üçgen sayısı sınırlandırılır. Bu nedenle küçük/ince anatomik bölgeler kaybolabilir; arayüz örnekleme aralığını açıkça gösterir.
- Bu, kaynak atlas etiketlerinden türetilmiş yaklaşık 3D yüzeydir; manuel segmentasyon, histolojik mikroyapı, gerçek nöron/sinaps veya klinik/cerrahi model değildir. NIfTI'nin affine dönüşümü uygulanır ancak yoğun örnekleme nedeniyle yüzeyler voxel bloklarına benzer.
- NIfTI qform/sform koordinat açıklaması: https://nifti.nimh.nih.gov/nifti-1/documentation/nifti1fields/nifti1fields_pages/qsform.html/document_view.html
- Okuyucu sürümü 0.8.1 kullanılır; sürüm notları qform quaternion hesabına yönelik bir düzeltme içerir.


## Part 2 — Aşama 1: Çok bölmeli, ateşleyen yapay nöronlar

- `original/cat-biophysical-neurons.js`, 4 davranış popülasyonuna dağıtılmış 96 hesaplamalı nöron içerir. Bu sayı gerçek kedinin biyolojik nöron sayısı değildir; etkileşimli simülasyon için küçük bir örneklemdir.
- Her nöronda soma, apikal ve bazal dendrit, akson sinyali, uyarıcı/baskılayıcı sinaptik iletkenlik, refrakter dönem ve adaptasyon değişkenleri bulunur.
- Zar potansiyeli sızıntı, dendrit girdisi ve sinaptik iletkenlik etkileriyle küçük zaman adımlarında güncellenir; eşik aşılınca aksiyon potansiyeli/spike üretilir.
- Ağda seyrek, deterministik uyarıcı ve baskılayıcı bağlantılar vardır. Basitleştirilmiş eş-zamanlı ön/arka izlere dayalı plastisite, ödül sinyalinden küçük bir modülasyon alır.
- `CognitiveCatBrain.step(dt,state,near,stimuli)` mevcut API'si korunur; karar popülasyonlarının sürüş sinyalleri yeni nöron ağına verilir. Eski 24 hücrelik grup görünümü geriye dönük uyumluluk için tutulur.
- `snapshot().neuronalDynamics` nöron sayısını, bağlantı sayısını, grup voltajlarını, spike sayılarını, ortalama ateşleme oranlarını ve ortalama sinaps ağırlığını sunar.
- Bilimsel sınır: Bu model tam Hodgkin–Huxley iyon kanal modeli, morfolojik olarak rekonstrükte edilmiş tekil kedi nöronları, gerçek hücre sayısında simülasyon veya gerçek kedi connectome'u değildir. Kompakt, çok bölmeli ve iletkenlik tabanlı bir davranışsal ağ yaklaşımıdır.


## Part 2 — Aşama 2: İyon kanalları, akson iletimi ve nörotransmitter döngüsü

- `original/cat-biophysical-neurons.js` hücrelere voltaja bağlı sodyum aktivasyonu (`m`), sodyum inaktivasyonu (`h`) ve potasyum aktivasyonu (`n`) kapı değişkenleri ekler. Bunlar Hodgkin–Huxley yaklaşımından esinlenen indirgenmiş kapı dinamikleridir.
- Hücre popülasyonunda piramidal-benzeri uyarıcı, hızlı baskılayıcı interneuron-benzeri, duyusal relay-benzeri ve projeksiyon/motor-benzeri hesaplamalı hücre tipleri ayrılır. Bu etiketler gerçek histolojik hücre rekonstrüksiyonu anlamına gelmez.
- Akson bağlantılarında miyelinli ve miyelinsiz iletim için farklı gecikmeler kullanılır; sinaptik olaylar gecikme kuyruğunda taşınır.
- Uyarıcı bağlantılarda glutamat/AMPA-benzeri, baskılayıcı bağlantılarda GABA/GABA-A-benzeri iletim tanımlanır. Vezikül havuzu, olasılıksal olmayan sabit salım vekili, sinaptik aralıkta nörotransmitter birikimi, temizlenme/geri alım ve havuz yenilenmesi izlenir.
- `snapshot().neuronalDynamics` artık hücre tipi adetlerini, Na/K kapılarını, miyelinli akson sayısını, kuyruktaki sinaptik olayları, salınan/temizlenen nörotransmitter miktarlarını ve vezikül havuzunu raporlar.
- Bilimsel sınır: Bu model tam Hodgkin–Huxley denklemlerinin kalibre edilmiş çözümü, gerçek kediden ölçülmüş kanal kinetikleri, gerçek nörotransmitter konsantrasyonları veya akson çapı/segment uzunluğu anatomisi değildir. Sayısal parametreler kararlı ve hızlı bir davranış simülasyonu için temsili seçilmiştir.


## Part 2 — Aşama 3: Reseptör dinamikleri ve gelişmiş sinaptik plastisite

- original/cat-biophysical-neurons.js uyarıcı sinapslarda AMPA ve NMDA-benzeri, baskılayıcı sinapslarda GABA-A ve yavaş GABA-B-benzeri reseptör durumlarını ayrı zaman sabitleriyle izler.
- NMDA akımı, membran voltajına bağlı magnezyum blokajının indirgenmiş bir fonksiyonuyla modüle edilir. Bu, tam reseptör biyofiziği veya iyon çözeltisi simülasyonu değildir.
- Her sinapsın presinaptik ve postsinaptik zaman izi bulunur. Önce presinaptik, ardından postsinaptik etkinlik LTP-benzeri güçlenme; ters sıra LTD-benzeri zayıflama oluşturur. Ağırlıklar 0–0.4 aralığında tutulur.
- Kalsiyum-benzeri iz ve sınırlı eligibility izi, ödül sinyalinin yalnızca yakın zamanda etkinleşmiş bağlantıları küçük miktarda modüle etmesini sağlar. Nötr ödül kendi başına sürekli ağırlık artışı üretmez.
- Vezikül havuzları salım sonrası azalır ve etkinlik azaldığında zaman sabitli biçimde yenilenir; kısa süreli kolaylaşma/depresyon vekilleri de izlenir.
- snapshot().neuronalDynamics.synapticTransmission reseptör sınıflarını, ortalama kalsiyum-benzeri izi ve eligibility düzeyini raporlar. nmdaVoltageBlock() ve applySynapticPlasticity() test edilebilir yardımcı fonksiyonlardır.
- Bilimsel sınır: AMPA/NMDA/GABA reseptörleri ve LTP/LTD mekanizmaları biyolojiden esinlenen hesaplamalı vekillerdir. Gerçek kediden ölçülmüş kinetik, hücre tipine özgü sinaptik parametreler veya birebir biyolojik plastisite değildir.

## Part 2 — Aşama 4: Yönlendirilmiş sinir yolları ve çoklu-duyu aktarımı

- `original/cat-biophysical-neurons.js`, 12 isimlendirilmiş işlevsel yol için ayrı, yönlü projeksiyon bağlantıları kurar. Görsel ilişkilendirme, işitsel yönelim, somatik refleks, koku-beslenme, vestibüler koordinasyon, bellek-bağlamı, tehdit modülasyonu, eylem seçimi, motor geri bildirim, homeostatik sürüş, sosyal öğrenme ve uyarılma düzenleme yolları izlenebilir.
- Her yolun kaynak/hedef popülasyonu, temsil ettiği geniş işlevsel bölge ilişkisi, bağlantı ağırlığı ve iletilen sinyal olayı sayısı `snapshot().neuronalDynamics.pathways` içinde raporlanır.
- Görsel, işitsel, dokunma, koku ve denge kanalları `CatSensorySystem` üzerinden filtrelenir ve ilgili nöron popülasyonlarına farklı kazançlarla aktarılır. Eski `step(dt,state,near,stimuli)` arayüzü korunur.
- Yol bağlantıları, gerçek kedi beyaz madde atlasındaki tek tek doğrulanmış lif demetlerinin voxel-voxel rekonstrüksiyonu değildir. İsimler işlevsel devre hipotezlerini temsil eder; yönler ve kazançlar etkileşimli simülasyon için seçilmiş yaklaşık parametrelerdir.
- Bu aşama, gerçek DTI verisiyle bireysel akson güzergâhı, sinaps konumu veya biyolojik bağlantı yoğunluğu çıkardığını iddia etmez. Kaynak anatomik atlas ve DTI sınırlamaları Part 1 kaynak notlarında korunur.
## Part 2 — Aşama 5 ve Part 3–4 bütünleştirme: ritimler, dikkat, tahmin ve sensorimotor döngü

- original/cat-network-integration.js, dört işlevsel popülasyonun aktivitesinden delta/theta/alpha/beta/gamma bantlarına benzeyen yavaş güç göstergeleri ve bölgesel faz uyumu üretir. Bunlar gerçek EEG kaydı veya kalibre edilmiş kedigil osilasyonları değildir.
- Dikkat seçimi görsel, işitsel, dokunsal, koku, denge, ihtiyaç ve yenilik sinyalleri arasında rekabet eden bir kazanan seçer. Tahmin katmanı beklenen sürüş ile gözlenen spike yoğunluğu arasındaki hata vekilini izler.
- Homeostatik katman ortalama ateşleme hızına göre sınırlı bir uyarılabilirlik göstergesi tutar. Sensorimotor katman eylem sürüşünü motor çıktısı ve duyusal geri bildirimle karşılaştırır; efference-copy ve kapalı döngü uyum göstergeleri üretir.
- CognitiveCatBrain, entegrasyon durumunu her adımda günceller ve snapshot().networkIntegration altında sunar. Önceki adımın dikkat bias'ı sonraki nöral sürüşe küçük ve sınırlı katkı verir. Eski step(dt,state,near,stimuli) dönüşü değişmez.
- Bu bütünleştirme Part 3'teki duyusal algı, hafıza, ihtiyaç/duygu, karar ve motor sistemlerini; Part 4'teki çevre geri bildirimi ve davranış öğrenme modüllerini tek simülasyon döngüsünde bir araya getirir. Mevcut oyun sahnesinin sağladığı girdilerin dışına çıkıp gerçek kamera, mikrofon veya fiziksel sensör verisi üretmez.
- Bilimsel sınır: EEG bantları, faz senkronizasyonu, dikkat, tahmin hatası, homeostatik uyarılabilirlik ve efference-copy basitleştirilmiş hesaplamalı göstergelerdir. Gerçek kedide ölçülmüş sinirsel ritimler, bilinç veya birebir kortikal-beyin sapı bağlantı modeli değildir.
## Bilimsel doğrulama yükseltmesi — bağlı osilatörler ve davranış regresyonu

- `original/cat-network-integration.js` artık dört işlevsel grubun fazını sabit hızla ilerletmekle kalmaz; Kuramoto-tipi faz çekimiyle gruplar arasında sınırlı bağlantılı osilatörler kullanır. Güncelleme eşzamanlı önceki fazlardan hesaplanır; `snapshot().networkIntegration` fazları, grup frekans vekillerini, faz-kilitlenme göstergesini ve ateşleme-hızı benzerliğini raporlar.
- Sinirsel entegrasyonun homeostatik uyarılabilirlik ve ritmik faz göstergeleri bir sonraki simülasyon adımında nöron popülasyonlarının sürüşünü küçük, sınırlı bir kazançla etkiler. Bu geri besleme eski `step(dt,state,near,stimuli)` arayüzünü değiştirmez.
- `original/cat-behavior-validation.js`, besin arama/beslenme, oyun-öğrenme, dinlenme/uyku ve güvenli keşif için dört deterministik regresyon senaryosu sağlar. Her senaryo beklenen eylemi, gerçek eylemi ve en iyi iki skor arasındaki farkı raporlar.
- Senaryo kategorileri Kappel et al. (2024) evcil kedi etogramındaki besin edinimi, dinlenme/uyku, oyun-öğrenme ve yönelim/hareket başlıklarından esinlenen geniş yazılım testleridir. Bu testler makaledeki video kayıtlarının tekrar analizi, gerçek kedi gözlem verisi veya klinik davranış normları değildir.
- Kaynak: Kappel et al. (2024), *Ethogram of the Domestic Cat*, Pets 1(3), 284–314, DOI: 10.3390/pets1030021. Makale 170 kedinin 55.31 saatlik video gözlemine dayanan 12 işlevsel davranış kategorisini tanımlar: https://www.mdpi.com/2813-9372/1/3/21
- Sosyal davranışların ayrı ve daha ayrıntılı kodlanması için Van Belle et al. (2025), *Ethogram of Feline Social Interactions*, Applied Animal Behaviour Science 293, 106862, DOI: 10.1016/j.applanim.2025.106862; gözlemci güvenilirliği raporlanmıştır: https://doi.org/10.1016/j.applanim.2025.106862
- Test paketi artık faz bağlaşımı, frekansların durumla değişmesi, fazların sonlu aralıkta kalması, dört davranış regresyon senaryosu ve 2.400 adımlık değişken durum/duyu kararlılık kontrolünü kapsar.
- Bilimsel sınır: Kedi EEG verisiyle kalibre edilmiş osilatör değildir; fazlar ve frekanslar gerçek elektroensefalografi ölçümü sayılmaz. Dört senaryonun geçmesi yalnızca yazılımın tanımlanan beklentilere uyduğunu gösterir; gerçek kedilerde davranış doğruluğu veya biyolojik eşdeğerlik kanıtlamaz.

## Empirical behavior validation — annotated observation data

- `original/cat-empirical-validation.js` adds a provenance-aware evaluation pipeline for independently annotated domestic-cat observations. It validates species, source title/URL, license, observation method, observer, unique record IDs, action labels and input ranges before running a model comparison.
- Each record supplies an observed action plus normalized model inputs (need state, nearby context and sensory cues). The evaluator runs a fresh brain instance per observation and reports accuracy, balanced accuracy, macro-F1, per-class precision/recall/F1, a confusion matrix and Cohen's kappa.
- `data/behavior-observations-template.csv` is an empty header-only template. It contains no invented or synthetic animal observations. The test fixture in the automated suite is explicitly labelled as a hand-authored software fixture and must never be reported as empirical evidence.
- To produce a real benchmark, independently annotate a legally usable feline video or published supplementary dataset, document the sampling protocol and observer, and map only observable behavior labels to the four model actions. Model inputs must be recorded or operationally defined before evaluating; do not infer hunger, stress or internal state from video unless the annotation protocol supports it.
- Metrics describe agreement on the supplied sample only. They are not population-level estimates without an appropriate sampling design, inter-rater reliability, uncertainty intervals and held-out evaluation. This pipeline does not download or claim to contain a real cat video dataset.


### External real-observation candidate: Cat Royale Comprehensive Dataset

- Primary source: Hartley et al. (2026), *Cat Royale Comprehensive Dataset*, Zenodo v1.1, DOI [10.5281/zenodo.24133446](https://doi.org/10.5281/zenodo.24133446).
- The record describes more than 500 hours of video from three cats, with 813 CRCD-act clips and 1,442 labelled cat instances. The CRCD-act annotations include expert-labelled ethogram actions and per-frame bounding boxes; train/validation/test splits are supplied.
- Dataset files and annotations are available from [the Zenodo record](https://zenodo.org/records/24133446). Licence: CC BY-NC-ND 4.0. DIGI-CAT does not copy or redistribute the dataset files.
- `adaptCrCdActionAnnotation()` maps only six labels with defensible broad correspondences: Eating → eat; Object play/Locomotor play → play; both Resting labels → rest; Exploring the area or objects → explore. Other labels (for example staring, grooming, hunting and social behaviours) remain excluded rather than being forced into an incorrect class.
- CRCD action labels alone do not provide hunger, energy, curiosity, stress or sensory inputs required by the current cognitive model. The adapter therefore requires separately measured/annotated `featuresByClip`; without those features, labelled clips are reported as excluded and are not counted as successful model comparisons.
- The published ethogram study's original 55.31 hours of video is available from its authors upon reasonable request, not as a public raw-video download. See Kappel et al. (2024), https://www.mdpi.com/2813-9372/1/3/21.
- No CRCD video or action-label records have been bundled into this repository. Automated adapter tests use explicitly synthetic fixtures only; empirical accuracy remains unmeasured until real clip-level features are supplied and evaluated on a held-out split.


## Video-derived sensory input (offline and browser paths)

- `tools/analyze_cat_video.py` samples a local video with OpenCV and exports per-sample frame-to-frame luminance difference as a bounded visual-motion proxy plus scene brightness. It runs locally, does not upload frames, and requires `pip install opencv-python`.
- Example: `python tools/analyze_cat_video.py ./cat-video.mp4 --sample-fps 2 --output digicat-video-features.json`.
- `site/cat-video-sensor-bridge.js` provides `CatVideoSensorBridge` for a user-selected HTML video element. Call `bridge.sample(videoElement)` after the video has decoded a frame; it measures downsampled luminance change and calls `brain.stimulate("visual", value)`. It is a reusable integration component and does not automatically attach itself to the game UI.
- Only visual scene-change input is measured. Camera movement, lighting changes and other moving objects also affect the signal. This is not a cat detector, pose estimator, action recognition model or emotion detector.
- Audio, touch, smell, balance, hunger, energy, stress and curiosity remain unknown unless independently measured. The extractor writes null for unmeasured sensory channels and never invents internal states. CRCD action labels may be evaluated separately; they are not inferred from motion magnitude.
- CRCD contains expert-labelled action clips, segmentation and pose annotations, but the dataset record lists very large video archives and a non-commercial/no-derivatives licence. Obtain access and review the dataset licence/terms before downloading or modifying video. The extractor accepts a local video supplied by the user; it does not automatically download restricted/copyrighted footage.
- Browser bridge and Python feature tests are software tests only. Real CRCD video analysis and empirical model accuracy remain pending until an authorized clip is locally supplied and processed.


## CRCD-POS 18-point pose conversion

`tools/convert_crcd_pose.py` converts authorized annotation exports into DIGI-CAT normalized 2D pose features. It accepts:
- JSON: a list of records or `{"records":[...]}`. Each record needs `image_width`, `image_height`, and named `keypoints` (points as `[x,y,confidence]` or `{"x":...,"y":...,"confidence":...}`). Optional `keypoint_names` supports ordered lists.
- CSV: one row per cat/frame, with `record_id,subject_id,image_width,image_height` and `<keypoint>_x`, `<keypoint>_y`, optional `<keypoint>_confidence` columns for the 18 CRCD names.

Example:
```powershell
python tools/convert_crcd_pose.py authorized-pose-export.json --output digicat-pose-features.json
```

The 18 names follow the CRCD paper: left/right back paw, elbow, eye, front paw, hip, knee, shoulder, plus neck, nose, root_of_tail, tip_of_tail. CRCD-POS contains 5,000 frames and annotates visible keypoints only. Many frames include multiple cats, so preserve each subject ID and never merge different cats into one skeleton.

Features include normalized keypoint coordinates, visibility ratio, visible segment lengths, head/body vectors, left-right geometry, and tail vector. They describe 2D pose, not 3D anatomy, emotion, intention, or neural activity. Temporal motion needs multiple ordered frames for the same tracked cat.

**Format caveat:** The public paper and record document the annotation content and point names, but do not establish enough detail to safely assume the ZIP's internal file layout. This converter therefore uses an explicit JSON/CSV interchange format and does not claim to parse the CRCD ZIP directly. Inspect the archive README/schema or convert it to this format first.

The converter is offline and makes no network requests. It does not download or redistribute source files. Check current file access and license terms before processing CRCD annotations.


## Part 51–52 — Per-cat pose sequences and visual brain input

- `tools/convert_crcd_pose.py` now preserves optional `frame_index` and `timestamp_seconds` metadata from each annotation record.
- `tools/analyze_pose_sequences.py` groups records by subject ID, orders each cat's frames by timestamp, and estimates normalized 2D center velocity, direction, and acceleration. If timestamps are absent, frame indices require an explicit `--fps` value.
- Long gaps, duplicate timestamps, and missing pose centers do not produce motion estimates. Different subject IDs are never joined into one trajectory.
- Example pipeline:
  ```powershell
  python tools/convert_crcd_pose.py authorized-poses.json --output digicat-pose-features.json
  python tools/analyze_pose_sequences.py digicat-pose-features.json --output digicat-temporal-pose.json
  ```
- `site/cat-pose-brain-bridge.js` exposes `CatPoseBrainBridge`. It accepts temporal records and sends a bounded visual stimulus to a brain object exposing `stimulate("visual", intensity)`. It tracks each subject separately and rejects missing timestamps/centers.
- The bridge is a reusable integration module and is not yet wired into the main game UI. It does not set motor commands or infer emotion/intent. 2D motion may include camera movement and perspective effects.
- Tests cover per-subject separation, speed/direction, timestamp requirements, gap handling, invalid inputs, bounded sensory stimulation, and reset behavior.


## Pose track quality audit

- `tools/audit_pose_tracks.py` denetlenmiş pose JSON dosyasında kedi kimliği başına kayıtları ayırır.
- Aynı kedi/aynı kare tekrarlarını ve olağandışı büyük 2D merkez sıçramalarını raporlar; kayıtları otomatik birleştirmez, kimlikleri değiştirmez.
- Örnek: `python tools/audit_pose_tracks.py digicat-pose-features.json --output digicat-track-audit.json`
- Büyük sıçrama gerçek hızlı hareket, kamera hareketi, sahne kesmesi veya kimlik karışması olabilir. Bu nedenle uyarı tek başına kimlik değişimini kanıtlamaz.
- Temiz rapor da kedinin kimliğinin kesin doğru takip edildiğini kanıtlamaz; doğrulanmış bir takipçi ve insan kontrolü gerekir.


## Explainable pose-motion candidates

- `tools/classify_pose_motion.py` converts temporal image-center speed into three transparent candidates: `stationary_like`, `locomotion_like`, and `rapid_image_motion`; missing/invalid motion becomes `insufficient_data`.
- Example: `python tools/classify_pose_motion.py digicat-temporal-pose.json --output digicat-motion-candidates.json`
- Default thresholds are configurable with `--stationary-below` and `--rapid-above`; they are provisional image-space thresholds, not calibrated biological cutoffs.
- These candidates are not trained predictions. Camera motion, zoom, perspective, tracking mistakes, and scene cuts can change speed.
- The current model cannot reliably label walking, running, sitting, lying, grooming, eating, or play. In particular, stationary-like does not prove rest/sleep and rapid image motion does not prove running/jumping.
- Never interpret these labels as emotion, intent, health, or neural activity.


## Paw motion rhythm analysis

- `tools/analyze_paw_cycles.py` examines the four annotated paw tracks separately for each tracked subject.
- It calculates normalized 2D paw speed from consecutive timestamped pose points, finds repeated local speed peaks, and reports peak intervals and their variability.
- Output labels are deliberately limited to `repetitive_paw_motion_candidate`, `non_periodic_or_unclear`, and `insufficient_data`. These are motion-pattern clues, not verified steps or walking/running labels.
- Example: `python tools/analyze_paw_cycles.py digicat-pose-features.json --output digicat-paw-rhythm.json`. If records contain frame indices instead of timestamps, provide the source frame rate with `--fps 30`.
- Tracks are never combined across subject IDs; large time gaps are excluded. Occluded or low-confidence paws are not guessed.
- Camera movement, viewpoint, occlusion, tracking swaps, and 2D projection can create misleading periodic patterns. This heuristic is not trained or empirically validated and cannot infer emotion, intention, pain, health, or neural activity.


## Multi-paw coordination analysis

- `tools/analyze_paw_coordination.py` compares simultaneous 2D speed-magnitude signals for six pairs among the four annotated paws, keeping each tracked subject separate.
- It reports paired sample counts and Pearson correlation, with conservative labels for positive coupling, opposing speed variation, weak/unclear coupling, or insufficient/constant data.
- Example: `python tools/analyze_paw_coordination.py digicat-pose-features.json --output digicat-paw-coordination.json`. Use `--fps 30` only when the input contains frame indices instead of timestamps.
- Large time gaps are not bridged. Only matching timestamps are compared; missing or occluded paw points are skipped.
- Correlation of speed magnitudes is not a validated gait or neural-coordination measure. It does not reveal movement direction, prove alternating steps, or identify walking/running. Camera motion, perspective, tracking errors, and irregular sampling can distort results.
- This is an explainable analysis tool, not a trained or empirically validated prediction system; it makes no inference about emotion, intention, pain, health, or neural activity.


## Annotation-aware behavior event sequences

- `tools/extract_behavior_sequences.py` builds a time-ordered event list for each tracked subject from normalized pose records.
- If an input record includes an explicitly annotated `interaction_target: {"x": ..., "y": ...}`, decreasing body-to-target distance can produce an `approach_candidate`; a paw moving toward that target while extending from the shoulder can produce a `paw_reach_candidate`.
- `contact_observed` is emitted only when the input explicitly contains `"contact_observed": true`. The tool never guesses contact from close coordinates.
- After a reach or explicitly annotated contact, increasing body-to-target distance can produce a `withdrawal_candidate`.
- Example: `python tools/extract_behavior_sequences.py digicat-pose-features.json --output digicat-behavior-sequences.json`. For frame-index-only inputs, supply the known source frame rate with `--fps 30`.
- Subject tracks remain separate and gaps larger than the configured maximum are not bridged. Missing targets prevent target-relative approach/reach/withdrawal candidates.
- These are descriptive 2D geometry candidates, not validated ethogram labels. Target annotations and tracking quality matter. Event order does not reveal motivation, emotion, intention, causation, or neural activity.


## Part 11 — Gözlenen olay örüntülerinin hafızası

- `tools/learn_behavior_patterns.py`, davranış dizisi aracının ürettiği olayları her `subject_id` için ayrı bir gözlem hafızasına dönüştürür.
- Zaman damgalarına göre sıralanan olaylarda art arda gelen geçişleri sayar; varsayılan olarak en az iki kez görülen geçişleri `repeated_observation` olarak kaydeder.
- Son gözlenen olaydan sonra geçmişte tekrar tekrar hangi olayın geldiğini `next_event_candidates` alanında gösterebilir. Bu bir garanti veya nedensel tahmin değildir; yalnızca geçmiş sıklığıdır.
- Örnek: `python tools/learn_behavior_patterns.py digicat-behavior-sequences.json --output digicat-observed-pattern-memory.json`. Daha güçlü tekrar eşiği için `--min-support 3` kullanılabilir.
- Bu araç mevcut tarayıcıdaki `CatMemorySystem` kodunu değiştirmez veya canlı oyuna dış veri enjekte etmez; araştırma veri setleri için ayrı ve denetlenebilir bir çevrimdışı hafıza katmanıdır.
- Bu, kedinin biyolojik hafızasını kopyalamaz. Kaynak etiketlerin belirsizliğini taşır; duygu, niyet veya sinirsel durum çıkarımı yapmaz.


## Etap 24 — biyofiziksel nöron ağı yapısal denetimi

- `original/cat-neuron-model-audit.js`, indirgenmiş iletkenlik tabanlı nöron ağını değiştirmeden denetler.
- Nöron kimlikleri ve grupları, membran/kanal değerlerinin sonluluğu, kanal kapılarının 0–1 aralığı, negatif olmayan etkinlik değerleri, sinaps uçlarının geçerliliği, ağırlık sınırları, salım değişkenleri ve bekleyen olay referansları kontrol edilir.
- Rapor; yapısal hataları, nöron/sinaps sayılarını, hücre türlerini, grupları ve bekleyen olayları ayrı ayrı verir.
- Testler hem yeni ağı hem tekrarlı duyusal/ödül girdileri altındaki ağı denetler; ayrıca bozuk kanal kapısı ve geçersiz sinaps hedefini yakaladığını doğrular.
- **Bilimsel sınır:** Denetimden geçmek biyolojik doğruluk anlamına gelmez. Modelin kanal, membran, sinaps ve plastisite parametreleri hâlâ kedi ölçümlerine göre kalibre edilmemiştir. 96 hücre, gerçek kedinin 1,2 milyar üzerindeki tahmini beyin nöronlarının birebir simülasyonu değildir.
- Otomatik testler `cat-neuron-model-audit.test.js` içinde; CI iş akışına ve sözdizimi denetimine eklenmiştir.
