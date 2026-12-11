# DIGI-CAT

DIGI-CAT, kedi davranışlarını basit bir simülasyon ortamında incelemek için geliştirilen açık kaynaklı bir araştırma prototipidir.

> **Bilimsel sınır:** Bu proje gerçek bir kedinin beynini kopyalamaz; bilinç veya öznel deneyim simüle ettiğini iddia etmez. Etap 2, kedi nörobiyolojisinden esinlenen çok bölgeli, açıklanabilir bir hesaplamalı beyin prototipidir.

## Hücre sınıfı ve bölge kanıt eşlemesi

Kedilerde yayımlanmış kortikal ateşleme örüntüleri yalnızca kaynaklarda açıkça gözlendiği belirtilen alanlarla [hücre-bölge kanıt kayıtlarında](brain/original/cat-cell-region-evidence.js) eşleştirilir. Genel simülatör hücre rolleri deneysel kalibrasyon olmadan bu sınıflara atanmaz.

## Kanıta dayalı anatomi kayıtları

Beyin bölgesi ve hücre sayısı iddiaları için kaynak, örneklem, kapsam ve kanıt türü metadata'sı [anatomik kanıt kayıt sisteminde](brain/original/cat-anatomical-evidence.js) tutulur. Kaynakta ayrı raporlanmayan değerler `null` kalır; denetleyici eksik kaynakları ve türetilmiş değerlerde eksik açıklamaları yakalar.

## Çok çözünürlüklü mimari taslağı

Biyolojik kaynakları, bölgesel popülasyonları ve seçilmiş mikrodevreleri bir araya getirmeye yönelik aşamalı tasarım [Çok Çözünürlüklü Mimari Taslağı](MULTISCALE_ARCHITECTURE.md) belgesindedir.

## Biyolojik ölçek denetimi

Mevcut açık nöron prototipi, anatomik toplulaştırma ve gerçek biyolojik ölçek arasındaki farklar ile sonraki mimari gereksinimler [Biyolojik Ölçek Denetimi](BIOLOGICAL_SCALE_AUDIT.md) belgesinde açıklanır.

## Duyusal girdi modeli ve bilimsel sınırlar

Tarayıcı sahnesindeki görsel/koku vekilleri, duyusal kanal birleştirmesi, bölge etkinliği ve modelin ölçmediği biyolojik olgular [Duyusal Girdi Modeli](SENSORY_INPUTS_MODEL.md) belgesinde açıklanır.

## Davranış ve duyusal doğrulama protokolü

Gerçek kedi gözlemleriyle eylem uyumunu değerlendirme, veri bölme, ölçütler, CRCD etiket sınırları ve duyusal kanallar için ayrı doğrulama koşulları [Doğrulama Protokolü](VALIDATION_PROTOCOL.md) belgesinde tanımlanır.

## Özellikler
- 2B ortamda kedi durumları: açlık, enerji, merak ve stres
- Algı, karar, eylem ve hafıza katmanları
- Kural tabanlı utility karar sistemi
- Çok bölgeli LIF (Leaky Integrate-and-Fire) karar ağı
- Python Etap 2 modelinde 12 işlevsel bölge; 3D tarayıcı modelinde 14 yazılım bölgesi göstergesi (ayrı prototipler)
- Ödül-modülasyonlu plastisite, ilişkisel hafıza ve uyku pekiştirmesi
- Başsız simülasyon ve otomatik testler

## Kurulum
Python 3.10+ önerilir.
```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

## Çalıştırma
```bash
python main.py --brain utility
python main.py --brain cognitive
python main.py --headless --brain cognitive --steps 6000 --seed 1
python main.py --brain lif  # eski LIF deneyi
python main.py --brain utility  # kural tabanlı karşılaştırma
```

## Testler
```bash
python -m unittest discover -s tests -v
python -m unittest test_digicat -v
```

## Etap 2 — çok bölgeli bilişsel prototip

Yeni `digicat/cognitive_brain.py` modülü 12 işlevsel bölge, LIF eylem nüfusları, homeostatik ihtiyaç girdileri, bağlam tabanlı kısa/uzun süreli izler, ödül-modülasyonlu plastisite ve uyku sırasında bellek tekrarını içerir. Python simülasyonunda varsayılan beyin `cognitive` modelidir. 3D tarayıcı laboratuvarı ayrı bir JavaScript uygulaması olan `brain/original/cognitive-brain.js` dosyasını kullanır ve `REGION_LABELS` içinde tanımlı 14 yazılım bölgesi göstergesini sunar. Bu iki uygulamanın bölge sayısı ve iç yapısı aynı değildir; hiçbiri ölçülmüş kedi connectome'u değildir. Ayrıntılı durum: [ETAP2_PROGRESS.md](ETAP2_PROGRESS.md).

Bu prototipte bağlantı grafiği ve parametreler araştırma başlangıç değerleridir; ölçülmüş kedi connectome verisi değildir. Gerçek kedi beyninin birebir kopyası, gerçek nöron sayısı veya bilinç iddiası yapılmaz.

## v0.2 LIF prototipi
LIF nöronları sızıntılı membran potansiyelini ve eşik aşımında spike üretimini basitçe temsil eder. Dört çıktı popülasyonu (EAT, PLAY, REST, EXPLORE) sabit, elle belirlenmiş ağırlıklarla beslenir. Bu sürümde öğrenme/plastisite yoktur; ağ biyolojik ölçekte kalibre edilmemiştir.

Ayrıntılar: [DIGICAT_v0.2_PLAN.md](DIGICAT_v0.2_PLAN.md).

## Proje ilkesi
Sonuçlar ölçülebilir, tekrarlanabilir ve sınırları açıkça belirtilmiş deneyler olarak sunulur. Davranış taklidi, basitleştirilmiş sinirsel modelleme ve gerçek beyin emülasyonu birbirinden ayrı kavramlardır.

## Animal-AI deney alanı: DIGI-CAT beyin entegrasyonu

DIGI-CAT'in deney alanı, [Kinds-of-Intelligence-CFI/animal-ai](https://github.com/Kinds-of-Intelligence-CFI/animal-ai) araştırma ortamını kullanır. Eski ev/sahip kameralı tarayıcı simülasyonu artık deney alanı olarak kullanılmaz.

- `animal-ai-python` ve `animal-ai-unity` depoları Git submodule olarak bağlıdır.
- `integrations/animal_ai/run_digicat.py`, Animal-AI gözlemlerini DIGI-CAT `CognitiveBrain` karar katmanına aktarır.
- DIGI-CAT'ın yüksek seviye `eat / play / rest / explore` niyetleri, Animal-AI hareket eylemlerine dönüştürülür.
- Ray-cast gözlemleri basit engel farkındalığı sağlar; ortamın görev ödülü öğrenme geri bildirimi olarak beyne iletilir.
- Windows başlatıcısı: `run-digicat-animal-ai.bat`.
- Bağımlılıklar: `requirements-animal-ai.txt`. Güncel Animal-AI Python paketi Python 3.14+ gerektirir.

### Yerel çalıştırma

```powershell
py -3.14 -m venv .venv
.venv\\Scripts\\activate
python -m pip install -r requirements-animal-ai.txt
python integrations/animal_ai/run_digicat.py
```

İsteğe bağlı: `--headless`, `--steps 10000`, `--seed 42` veya `--arena path/to/arena.yaml` argümanları kullanılabilir.

**Önemli sınırlar:** Animal-AI fizik/arena ve gözlem altyapısıdır; hazır bir kedi beyni değildir. Animal-AI'deki görev nesneleri gerçek kedi ihtiyaçları değildir. `eat / play / rest` isimleri soyut model niyetleridir; bunların arena hareketlerine eşlenmesi gerçek beslenme/oyun/dinlenme davranışı anlamına gelmez. Proje bilinç veya gerçek biyolojik kedi beyni kopyası iddiasında bulunmaz.

### Tarayıcı WebGL uyarlaması

`integrations/animal_ai/unity_overlay/` içinde mevcut Animal-AI `TrainingAgent` karar girişini kullanan WebGL köprüsü vardır. `site/digicat-web-brain.js`, mevcut JavaScript `CognitiveCatBrain` modelini yükler; C# WebGL katmanı ajanın sağlık, ray algısı ve ödül geri bildirimini beyne aktarır. Hareket eşlemesi, Python entegrasyonundaki iki dallı Animal-AI eylem politikasını izler. Orijinal arena, görev, fizik, sensör ve ödül kodları değiştirilmez.

WebGL derlemesi `.github/workflows/build-animal-ai-webgl.yml` üzerinden elle başlatılır. GitHub Actions deposunda `UNITY_LICENSE` adlı gizli değişken gerekir. Kaynak köprü eklenmiş olsa da Unity WebGL derlemesi ve tarayıcıda gerçek çalışma testi başarılı olmadan deneyin çalıştığı iddia edilmez.

Tarayıcı sayfası: https://alimiranerr-arch.github.io/DIGI-CAT-Hako/demo.html

## DIGI-CAT Body Control API — iki beden modu

Tarayıcı 3D laboratuvarındaki GLB iskeletine `site/digicat-body-control.js` üzerinden bağlanan iki modlu beden kontrol katmanı eklendi:

- **Basic Mode:** Beyin durumuna göre mevcut animasyon kliplerini seçer ve yumuşak geçişle oynatır.
- **Advanced Body Mode:** Beyin sinyallerini kafa, boyun, kulak, kuyruk, omurga, ön/arka bacak, pati, çene, göz ve bıyık kemik gruplarına hedef dönüşler olarak aktarır. Tek tek eklemler `setJointTarget()` ile de hedeflenebilir.
- İki mod aynı `CognitiveCatBrain` karar kaynağını kullanır; ayrı bir ikinci beyin oluşturmaz.
- 3D laboratuvarında API `window.DIGICATBodyControl` üzerinden `setMode("basic" | "advanced")`, `setJointTarget()`, `setGroupTarget()` ve rig raporu ile erişilebilir.

**Geliştirme durumu:** Bu, ilk yazılım entegrasyon katmanıdır; gerçek kedi modelinin kemik adları, eklem eksenleri, limitleri ve hiyerarşisi teslim edilen GLB üzerinde ayrıca kalibre edilmelidir. İki kemikli bacak IK'si, ayak yere basma, denge, çarpışma/fizik harmanlaması ve uzun animasyon geçiş testleri henüz tamamlanmış sayılmaz. Otomatik API testleri, Unity/WebGL veya gerçek model üzerinde görsel doğrulamanın yerine geçmez.

## Araştırma ve katkı açıklaması

Proje, bir öğrenci tarafından başlatılmış ve bireysel olarak yürütülmektedir. Araştırma fikri, proje kararları ve deneyin yönlendirilmesi proje sahibine aittir. Yazılım geliştirme ve kod inceleme süreçlerinde yapay zekâ araçlarından destek alınmıştır. Harici model ve varlıkların kaynak/lisans bilgileri kullanıldıkları sürümde ayrıca belirtilmelidir.

## Özel teşekkürler

- **Grab3D:** DIGI-CAT için 3D model kaynağı.
- **ImgTo3D:** Görselleri ücretsiz kullanım imkânıyla Blender'da kullanılabilen 3D modellere dönüştürmemize yardımcı olduğu için.

Not: ImgTo3D'nin çıktısı GLB gibi Blender'da açılabilen 3D model formatıdır; .blend dosyası değildir. Model Blender'da açılıp düzenlendikten sonra ayrıca .blend olarak kaydedilebilir.


## Etap 1 — yaşam ve fizik prototipi

Tarayıcı laboratuvarına `site/etap1-systems.js` ile hızlandırılmış yaşam takvimi, yavru kediden yetişkine görsel ölçek gelişimi ve etkileşimli ev eşyaları için ilk fizik prototipi eklendi. Bardak, tabak, mama kutusu ve oyuncak top; yerçekimi, yüzey teması, sekme ve basitleştirilmiş çarpışmalarla hareket eder. Nesneye tıklayarak hareket başlatılabilir.

Bu fizik sistemi henüz üretim kalitesinde genel amaçlı fizik motoru değildir. Gerçekçi çarpışma doğruluğu, karmaşık eklemler, kırılma ve sıvı fiziği sonraki geliştirme işidir. Kedi büyümesi hızlandırılmış bir görsel yaklaşımdır; biyolojik gelişimin birebir kopyası değildir. İnsan cinsiyet tercihi arayüzü eklenmiştir, ancak mevcut iki GLB adayının cinsiyet/rig özellikleri doğrulanmamıştır.

Ayrıntılı durum: [ETAP1_PROGRESS.md](ETAP1_PROGRESS.md) ve [ETAP2_PROGRESS.md](ETAP2_PROGRESS.md).


## Etap 12 — zamanla zayıflayan gözlem örüntüsü hafızası

Önce `tools/learn_behavior_patterns.py`, tekrarlanan olay geçişlerini artık ilk ve son gözlem zamanlarıyla kaydeder. Ardından `tools/decay_behavior_memory.py`, her geçiş için üstel azalma modeliyle bir `effective_support` puanı hesaplar.

- Varsayılan yarı ömür 86.400 saniyedir (1 gün); bu yalnızca yazılımın ayarlanabilir varsayılanıdır, biyolojik olarak ölçülmüş bir kedi parametresi değildir.
- `active`, `fading` ve `forgotten_candidate` etiketleri eşiklere göre hesaplanır.
- Ham gözlem sayıları ve zaman damgaları korunur; hiçbir kaynak gözlem silinmez.
- Varsayılan değerlendirme zamanı her kedinin kendi son gözlemidir. `--as-of` ile ileri tarihli senaryo deterministik olarak denenebilir.
- Bu, yazılımda kanıt ağırlığının zamanla azalmasıdır; kedinin gerçek unutma mekanizmasının modeli değildir.

Örnek:
```bash
python tools/learn_behavior_patterns.py digicat-behavior-sequences.json --output digicat-observed-pattern-memory.json
python tools/decay_behavior_memory.py digicat-observed-pattern-memory.json --output digicat-decayed-pattern-memory.json --half-life-seconds 86400
```


## Etap 14 — gözlem partisi tekilleştirme ve kaynak izi

`tools/learn_behavior_patterns.py` artık kaynak gözlem verisinin kanonik JSON SHA-256 parmak izini hafızaya yazar. `tools/reinforce_behavior_memory.py` gelen partinin parmak izini mevcut hafızayla karşılaştırır; aynı parti daha önce eklenmişse birleştirmeyi durdurur ve çift sayımı engeller.

- Birleştirilen hafıza, uygulanan kaynak parti parmak izlerini taşır.
- Eski sürüm hafızalarında parmak izi yoksa, yalnızca tamamen aynı eski hafıza girdisi tanınabilir; geçmişteki kısmi veri örtüşmeleri otomatik bulunamaz.
- Farklı ama kısmen örtüşen veri partileri otomatik tekilleştirilmez; kaynak kayıt kimliğiyle daha ileri tekilleştirme ayrı bir geliştirmedir.
- SHA-256 parmak izi kaynak verinin kendisi değildir; veri bütünlüğünü/aynı girdiyi tanımaya yarayan özet değerdir.

## Etap 13 — yeni gözlemlerle örüntüleri yeniden güçlendirme

`tools/reinforce_behavior_memory.py`, önceki örüntü hafızasını yeni ve **çakışmayan** gözlem partisiyle birleştirir. Aynı kediye ait aynı olay geçişleri birleştirilir; gözlem sayısı artar, ilk/son gözlem zamanları güncellenir. Kediler birbirine karıştırılmaz.

- Eski ham gözlem sayıları korunarak yeni partinin sayıları eklenir.
- Yeni gözlem daha güncelse son gözlem zamanı ve son olay güncellenir.
- Güçlendirilmiş çıktı tekrar `decay_behavior_memory.py` aracına verilebilir.
- **Önemli:** Aynı veri partisini iki kez ekleme; sistem kaynak kayıt kimlikleriyle otomatik tekilleştirme yapmaz ve sayıları çift sayar.
- Bu, etiketlenmiş gözlem kanıtının yeniden ağırlıklandırılmasıdır; kedinin biyolojik öğrenmesini veya sinaptik bağlantılarını ölçmez.

Örnek:
```bash
python tools/reinforce_behavior_memory.py eski-hafiza.json yeni-gozlemler.json --output guclenmis-hafiza.json
python tools/decay_behavior_memory.py guclenmis-hafiza.json --output guncel-hafiza.json
```


## Etap 15 — davranış gözlemi kalite denetimi

`tools/audit_behavior_observations.py`, davranış dizisi çıktısını hafızaya eklemeden önce yapısal kalite açısından denetler.

- Eksik/bozuk olay etiketleri ve zaman damgaları, negatif zamanlar ve olay-kedi kimliği uyuşmazlıkları hata olarak raporlanır.
- Geriye giden zaman sırası, aynı zaman damgasındaki yinelenen olaylar, eksik kanıt notları ve tutarsız olay sayacı uyarı olarak raporlanır.
- `structurally_clean` yalnızca denetlenen yapının tutarlı olduğunu belirtir; davranış etiketlerinin biyolojik olarak doğru olduğunu kanıtlamaz.
- Kaynak veri değiştirilmez veya otomatik düzeltilmez; rapor insan incelemesi içindir.

Örnek:
```bash
python tools/audit_behavior_observations.py digicat-behavior-sequences.json --output digicat-behavior-quality-audit.json
```


## Etap 16 — kalite kapısı ve insan incelemesi

`tools/gate_behavior_observations.py`, gözlem dizilerini Etap 15 denetiminden geçirir ve araştırma hafızasına girebilecek yapısal kayıtları ayırır.

- Varsayılan puan 100'dür; her hata 50, her uyarı 15 puan düşürür.
- Hata içeren kayıtlar eşik ne olursa olsun otomatik kabul edilmez.
- Varsayılan eşik 90 olduğundan uyarılı kayıtlar inceleme kuyruğuna ayrılır; yalnızca temiz kayıtlar hafıza girdisine geçer.
- `--minimum-score` ile eşik değiştirilebilir; eşik düşürmek uyarılı kayıtların kabulüne izin verir.
- Rapor kabul edilen kayıtları, karantinaya alınan kayıtları, neden kodlarını ve SHA-256 parmak izlerini korur.
- Bu puan biyolojik doğruluk veya bilimsel gerçeklik puanı değildir; yalnızca biçimsel kalite göstergesidir.

Örnek:
```bash
python tools/gate_behavior_observations.py digicat-behavior-sequences.json --output digicat-quality-gate-report.json --accepted-output digicat-approved-behavior-sequences.json
python tools/learn_behavior_patterns.py digicat-approved-behavior-sequences.json
```

Kapı raporu ile kabul edilen kayıtların ayrı dosyaları oluşturulur. Kabul edilen dosya doğrudan örüntü hafızası aracına verilebilir. Kaynak gözlemler silinmez veya otomatik düzeltilmez.


## Etap 17 — boş ve yinelenen gözlem koruması

Etap 15 denetimi artık olay içermeyen dizileri `empty_event_sequence` uyarısıyla işaretler. Etap 16 kalite kapısı ayrıca aynı parti içindeki yinelenen `subject_id` dizilerini ve birebir aynı dizi parmak izlerini tespit eder.

- Boş diziler varsayılan eşikte araştırma hafızasına aktarılmaz.
- Aynı kediye ait birden fazla dizi, tek kayıt/tek kedi varsayımı altında insan incelemesine ayrılır; farklı zaman parçalarıysa önce bilinçli biçimde birleştirilmelidir.
- Birebir aynı diziler parmak iziyle yakalanır ve çift sayım önlenir.
- Eşik düşürülürse uyarı puanı politikasına göre kabul mümkün olabilir; varsayılan 90 puan bu kayıtları karantinaya alır.
- Bu kontroller veri yapısını ve olası tekrarları denetler; biyolojik doğruluğu doğrulamaz.


## Etap 18 — aynı kedinin zaman parçalarını ayırt etme

Kalite kapısı artık aynı `subject_id` değerini taşıyan her diziyi otomatik olarak kopya saymaz. Aynı kedinin birbirinden ayrı zaman aralıklarındaki kayıtları geçebilir; zaman aralıkları çakışan kayıtlar insan incelemesine ayrılır.

- Her dizinin geçerli, negatif olmayan zaman damgalarından başlangıç/bitiş aralığı çıkarılır.
- Aynı kediye ait aralıklar çakışıyorsa ilgili diziler `overlapping_subject_time_ranges` uyarısı alır.
- Birebir aynı diziler SHA-256 parmak iziyle ayrıca yakalanır.
- Zaman damgası bulunmayan veya geçersiz olan aralıklar için çakışma kararı verilemez.
- Bu kontrol olası veri tekrarını bulmaya yardımcı olur; kayıtların gerçekten aynı olayı gösterdiğini tek başına kanıtlamaz.


## Etap 19 — davranış gözlemleri için kaynak izi

`tools/attach_observation_provenance.py`, çıkarılmış davranış olaylarını kaynak pose kayıtlarıyla `subject_id` ve zaman damgası üzerinden eşleştirir. Olaylara kaynak veri kümesi/sürümü, video kimliği veya dosyası, kare numarası, kaynak kayıt kimliği, URL, lisans, anotasyon yöntemi ve mevcut güven puanlarını ekler.

Örnek:
```bash
python tools/attach_observation_provenance.py digicat-behavior-sequences.json digicat-pose-records.json --output digicat-provenance-sequences.json --fps 30
```

- Yaklaşma/erişme/uzaklaşma gibi iki kareye dayanan olaylarda uygun zaman aralığındaki önceki kare ve olay anındaki kare bağlanır; açıkça anotasyonla işaretlenen temas olayı yalnızca olay karesine bağlanır.
- Kaynak bilgisi yoksa `status: missing` yazılır; hiçbir kaynak, video, kare, lisans veya güven değeri uydurulmaz.
- `annotation_confidence` kaynak anotasyonunun verdiği puandır; `pose_mean_confidence` anahtar nokta/model puanıdır. İkisi de davranış etiketinin biyolojik olarak doğru olduğunu kanıtlamaz.
- Zaman eşleşmesi `subject_id` ve zaman damgası ile yapılır. Aynı kedide aynı zaman damgasına sahip birden fazla kayıt varsa son eşleşme seçilir ve bu belirsizlik çıktı sınırlamalarında açıklanır.
- Kaynak izi eklemek lisans izni sağlamaz; veri kümesinin erişim, atıf ve yeniden kullanım koşulları ayrıca kontrol edilmelidir.


## Etap 20 — kaynak kare kimliğiyle kısmi tekrar koruması

Etap 20, yalnızca bütün dosyanın aynı olup olmadığını değil, iki farklı veri partisinin aynı kaynak kareleri tekrar kullanıp kullanmadığını da denetler.

- `gate_behavior_observations.py`, farklı diziler arasında aynı `dataset_id + source_record_id` veya `dataset_id + video_id/video_filename + frame_index` kimliğini bulursa ilgili dizileri `overlapping_source_records` uyarısıyla insan incelemesine ayırır.
- `learn_behavior_patterns.py`, güvenilir kaynak kimliklerini hem kedi hafızasında hem de üst seviye hafıza kaydında saklar.
- `reinforce_behavior_memory.py`, yeni parti mevcut hafızayla en az bir kaynak kareyi paylaşıyorsa birleştirmeyi durdurur; böylece kısmi tekrarlar gözlem sayılarını şişirmez.
- Farklı kedilerin kayıtları birbirine karıştırılmaz.
- Kaynak kimliği bulunmayan eski veriler için kısmi tekrar tespiti yapılamaz; tam parti SHA-256 kontrolü çalışmaya devam eder.
- Kaynak kimliği benzersiz değilse veya yanlış atanmışsa otomatik tespit de yanılabilir. Bu kontrol veri kökeni eşleşmesini denetler; davranışın biyolojik doğruluğunu kanıtlamaz.

Önerilen akış:
```bash
python tools/attach_observation_provenance.py digicat-behavior-sequences.json digicat-pose-records.json --output digicat-provenance-sequences.json
python tools/gate_behavior_observations.py digicat-provenance-sequences.json --output digicat-quality-gate-report.json --accepted-output digicat-approved-behavior-sequences.json
python tools/learn_behavior_patterns.py digicat-approved-behavior-sequences.json --output digicat-observed-pattern-memory.json
python tools/reinforce_behavior_memory.py digicat-observed-pattern-memory.json yeni-hafiza-partisi.json --output digicat-reinforced-memory.json
```


## Etap 21 — bağımsız anotatör uyum ve anlaşmazlık denetimi

`tools/audit_annotation_agreement.py`, aynı kediye ve aynı kaynak kayıt/kareye ilişkin bağımsız anotasyonları karşılaştırır. Girdi biçimi `digicat-annotation-records-1.0` şemasıdır.

Örnek:
```bash
python tools/audit_annotation_agreement.py digicat-annotation-records.json --output digicat-annotation-agreement-audit.json
```

Her kayıt `subject_id`, `dataset_id`, `annotator_id`, `behavior_label` ve kararlı kaynak kimliği (`source_record_id` veya `video_id + frame_index`) taşımalıdır. İsteğe bağlı `event_scope`, farklı davranış sorularının yanlışlıkla karşılaştırılmasını önler.

- Aynı kaynak olayına farklı anotatörler aynı etiketi verdiyse `agreement`; farklı etiket verdiyse `disagreement_requires_human_review` raporlanır.
- Aynı anotatörün aynı kaynak olayına birden fazla kayıt girmesi ayrıca işaretlenir; tek anotatörün tekrarı bağımsız uzlaşma sayılmaz.
- Tek anotatörlü kayıtlar uyum oranına dahil edilmez.
- `annotation_confidence` 0–1 aralığında doğrulanır ama kalibre edilmiş olasılık veya biyolojik doğruluk kabul edilmez.
- Sistem çoğunluk etiketi seçmez, kaynak gözlemleri değiştirmez ve anlaşmazlıkları otomatik çözmez. İnceleme için rapor üretir.
- Uyum oranı yalnızca en az iki farklı anotatörün karşılaştırılabildiği, yinelenen anotatör kaydı olmayan kaynak gruplarından hesaplanır. Anotatörlerin aynı yanlılığı paylaşması hâlâ mümkündür.


## Etap 22 — anotasyon insan inceleme kuyruğu ve karar geçmişi

`tools/manage_annotation_review.py`, Etap 21 uyum raporundaki çözülmemiş kayıtları öncelikli bir inceleme kuyruğuna dönüştürür.

Kuyruğu oluştur:
```bash
python tools/manage_annotation_review.py build digicat-annotation-agreement-audit.json --output digicat-annotation-review-queue.json
```

Bir kaydı incele ve karar ekle:
```bash
python tools/manage_annotation_review.py decide digicat-annotation-review-queue.json --item-id review-ITEMID --decision needs_more_evidence --reviewer reviewer-1 --note "Kaynak kare belirsiz" --output digicat-annotation-review-queue.json
```

Karar seçenekleri: `accepted_label`, `needs_more_evidence`, `unresolved`, `annotation_invalidated`. `accepted_label` seçilirse `--selected-label` ile karşılaştırılan etiketlerden biri açıkça belirtilmelidir. Karar veren kişinin kimliği, notu, zamanı ve sıra numarası geçmişe eklenir; yeni kararlar eski kararların üzerine yazılmaz.

- Öncelik: etiket anlaşmazlığı yüksek, aynı anotatörün yinelenen kaydı orta, tek anotatörlü kayıt düşük.
- `build --decisions onceki-kuyruk.json` ile eski karar geçmişi yeni denetim kuyruğuna taşınabilir.
- Kararlı öğe kimliği kaynak kimliğinden türetilir; böylece aynı kaynak olayının önceki incelemesi yeniden bağlanabilir.
- Kuyruk önceliği biyolojik önem veya doğruluk puanı değildir. İnsan kararı da tek başına biyolojik gerçeği kanıtlamaz.
- Orijinal anotasyon kayıtları değiştirilmez; karar geçmişi ayrıca saklanır. Dosyayı Git'e göndermeden önce kişisel anotatör bilgilerini paylaşma iznini kontrol et.


## Etap 23 — anotatörler arası istatistiksel güvenilirlik

`tools/measure_annotation_reliability.py`, Etap 21'in kaynak kimliğiyle eşleştirilmiş anotasyon kayıtlarından şansa bağlı uyumu hesaba katan istatistiksel ölçüler üretir.

Örnek:
```bash
python tools/measure_annotation_reliability.py digicat-annotation-records.json --output digicat-annotation-reliability.json
```

- İki anotatörün ortak etiketlediği kaynak olayları için Cohen's kappa ayrı ayrı hesaplanır.
- Aynı sayıda ve aynı tam anotatör grubunca puanlanmış olay alt kümesi varsa Fleiss' kappa hesaplanır. Eksik anotatörlü dengesiz gruplar Fleiss hesabına katılmaz.
- Beklenen uyum 1 olduğunda kappa matematiksel olarak tanımsız raporlanır.
- Aynı anotatörün aynı olaya yinelenen puanları istatistikten çıkarılır ve sorun olarak raporlanır.
- Cohen/Fleiss kappa anotatör tutarlılığını şansa bağlı uyumun ötesinde ölçmeye çalışır; biyolojik doğruluğu veya bir etiketin gerçekliğini kanıtlamaz.
- Küçük örneklem, dengesiz etiket dağılımı, ortak anotatör yanlılığı ve görüntü belirsizliği sonucu etkileyebilir. Araç hiçbir etiketi otomatik olarak doğru seçmez.


## Etap 24 — kedide ölçülmüş kortikal ateşleme örüntüleri için kaynak kataloğu

`brain/original/cat-feline-firing-reference.js`, evcil kedinin korteksinde doğrudan elektrofizyolojik çalışmalarda raporlanan ateşleme örüntülerini kaynakları ve gözlendikleri beyin alanlarıyla kaydeder.

- Primer görsel kortekste regular-spiking (RS), fast-spiking (FS), intrinsic-bursting (IB) ve chattering (CH) sınıfları raporlanmıştır.
- Kedinin asosiyasyon korteksi çalışmalarında regular-spiking ve intrinsically bursting hücreler incelenmiştir.
- Motor korteks çalışması, hızlı/dar diken biçiminin tek başına inhibitör internöron anlamına gelmediğini; dar dikenli büyük katman-V piramidal hücre örneğini de göstermiştir.
- Her sınıf yalnızca kaynakta incelenen alanlarla ilişkilendirilir; tüm beyne genellenmez.
- Bu katalog mevcut 96 hücreli simülatörün parametrelerini değiştirmez. Mevcut iletkenlik, kanal ve sinaptik parametreler hâlâ kedi ölçümlerine göre kalibre edilmemiştir.
- Katalog denetimi kaynak bağlantılarını ve kapsamı doğrular; biyolojik doğruluğu değil.

Kaynaklar:
- Nuñez et al. (2003), kedi primer görsel korteksi: https://pubmed.ncbi.nlm.nih.gov/12626627/
- Nuñez et al. (1993), kedi asosiyasyon korteksi: https://pubmed.ncbi.nlm.nih.gov/8395586/
- Chen et al. (1996), kedi motor korteksi: https://pubmed.ncbi.nlm.nih.gov/8783228/

Testler: `brain/original/cat-feline-firing-reference.test.js`; GitHub Actions tarayıcı/ES modül kontrolüne eklendi.


## Etap 25 — simülatör hücre rolleri ile kedi elektrofizyolojisi arasındaki kanıt denetimi

`brain/original/cat-neuron-evidence-mapping.js`, mevcut simülatörün dört genel rolünü (pyramidal, interneuron, relay, motor) Etap 24'teki kedide ölçülmüş ateşleme örüntülerinden ayrı tutar.

- Hiçbir genel rol, yalnızca adı veya uyarıcı/baskılayıcı işlevi nedeniyle RS, FS, IB, CH gibi biyolojik sınıfa eşlenmez.
- Özellikle GABA kullanan genel `interneuron` rolü otomatik olarak fast-spiking kabul edilmez.
- Motor/projection rolü otomatik olarak dar dikenli katman-V piramidal hücre sayılmaz.
- Denetim, bilinçli olarak eşlenmemiş hücre tiplerini ve gerekçelerini raporlar; yeni biyolojik parametre uydurmaz.
- Bu etap simülatör dinamiklerini değiştirmez. Parametre kalibrasyonu için bölge/katman bazlı kedi ölçümleri ve uygun deney koşulları gerekir.

Test: `brain/original/cat-neuron-evidence-mapping.test.js`; CI içine eklendi.


## Etap 26 — nöron parametreleri için kaynak ve varsayım kaydı

`brain/original/cat-neuron-parameter-register.js`, mevcut hesaplamalı nöron modelinde kullanılan seçilmiş sabitleri ve hücre tipi varsayımlarını açık bir kayıtta toplar.

- Her sayısal sabit `illustrative_not_feline_fitted` olarak işaretlenir; biyolojik ölçüm değildir ve kaynak makale ataması yapılmaz.
- Hücre tipi başına sodyum/potasyum iletkenliği ve miyelin proxy bilgisi kayıtla karşılaştırılır.
- Denetim, kayıt ile çalışan simülatör arasında seçilmiş parametre ailelerinde sapma olup olmadığını bulur.
- `biologicalValidation: not_performed` ve `calibrationStatus: not_calibrated_to_feline_measurements` değerleri özellikle korunur.
- Bir denetimin geçmesi yalnızca kayıt bütünlüğünü ve kod-kayıt eşleşmesini gösterir; kedinin fizyolojisine benzerliği kanıtlamaz.

Testler ayrıca biyolojik ölçüm iddiası eklenmesini, yinelenen parametre kimliklerini ve kayıt-kod uyuşmazlığını yakalar. Gelecekte gerçek kalibrasyon için her parametrenin kedi türü, beyin bölgesi, deney hazırlığı, ölçüm birimi, belirsizliği ve doğrudan kaynak yayını ayrı ayrı belgelenmelidir.

```bash
node --experimental-default-type=module --test brain/original/cat-neuron-parameter-register.test.js
```


## Etap 27 — tekrarlanabilir hesaplamalı nöron deneyleri

`brain/original/cat-neuron-experiment-protocols.js`, aynı başlangıç koşullarında tekrarlanabilen dört yazılım senaryosu sağlar:

- `baseline`: dış uyarım olmadan sayısal temel durum.
- `brief_play_drive`: kısa süreli play-grubu girdisi.
- `repeated_play_drive`: aralıklı üç play-grubu girdisi.
- `visual_sensory_drive`: görsel duyu kanalına kısa süreli girdi.

Örnek:
```js
import { runCatNeuronExperiment } from "./brain/original/cat-neuron-experiment-protocols.js";

const result = runCatNeuronExperiment("brief_play_drive", {
  dt: 0.01,
  sampleInterval: 0.05,
  plasticity: true
});
console.log(result.measurements, result.audits);
```

Her sonuç; protokol tanımını, zaman adımını, örnekleme aralığını, grup voltaj/hız göstergelerini, spike sayılarını, sinaptik ağırlık özetini ve yapısal denetim sonuçlarını içerir. Aynı protokol ve seçeneklerle aynı iz/ölçüm çıktısı beklenir.

- Bu protokoller yalnızca bilgisayar simülasyonudur; canlı hayvan deneyi veya kedi üzerinde doğrulanmış deney protokolü değildir.
- Sonuçlar yalnızca mevcut kodun belirtilen girdilere verdiği yanıtı gösterir.
- Biyolojik doğrulama yapılmış veya kedi parametreleriyle kalibrasyon tamamlanmış sayılmaz.
- Modelin basitleştirilmiş nöron ve bağlantı yapısı, deney sonuçlarının gerçek kedi nöral aktivitesine doğrudan eşitlenmesine izin vermez.

Test: `brain/original/cat-neuron-experiment-protocols.test.js`; CI ve ES modül sözdizimi kontrolüne eklendi.

## Etap 28 — deterministik nöron deneylerini karşılaştırma

`brain/original/cat-neuron-experiment-comparison.js`, Etap 27 deney sonuçlarını aynı simülatör ayarları altında karşılaştırır.

Örnek kullanım:
```js
import { runCatNeuronExperiment } from "./brain/original/cat-neuron-experiment-protocols.js";
import { compareCatNeuronExperiments } from "./brain/original/cat-neuron-experiment-comparison.js";

const reference = runCatNeuronExperiment("baseline");
const candidate = runCatNeuronExperiment("brief_play_drive");
const comparison = compareCatNeuronExperiments(reference, candidate);
console.log(comparison.differences);
```

- Karşılaştırma yalnızca iki deneyin ortak zaman aralığındaki eşleşen örneklerini kullanır.
- Zaman adımı, örnekleme aralığı, ağ boyutu ve plastisite ayarı aynı olmalıdır; model denetimlerinden geçmemiş sonuçlar kabul edilmez.
- Grup bazında ortalama voltaj, gözlenen en yüksek ortalama hız ve örneklenmiş spike sayısı farkları raporlanır. Fark yönü her zaman **aday deney eksi referans deney** şeklindedir.
- Bu simülatör deterministik başlatıldığı için sonuçlar bağımsız biyolojik örnekler değildir. p-değeri, istatistiksel anlamlılık veya biyolojik etki tahmini üretilmez.
- Çıktı yalnızca yazılım modelinin verilen iki girdi altındaki davranışını karşılaştırır; kedi beyninden ölçüm, davranış kanıtı veya bilinç göstergesi değildir.

## Etap 29 — sayısal zaman-adımı hassasiyeti denetimi

`brain/original/cat-neuron-timestep-sensitivity.js`, aynı yazılım deneyini farklı entegrasyon zaman adımlarıyla yeniden çalıştırır ve sonuç farklarını raporlar.

Örnek kullanım:
```js
import { auditCatNeuronTimeStepSensitivity } from "./brain/original/cat-neuron-timestep-sensitivity.js";

const report = auditCatNeuronTimeStepSensitivity("brief_play_drive", {
  referenceDt: 0.01,
  candidateDts: [0.02, 0.01, 0.005],
  sampleInterval: 0.05
});
console.log(report.runs.map(run => ({
  dt: run.dt,
  spikeDelta: run.differencesFromReference.totalSpikes
})));
```

- Her çalışma aynı protokolü, ağ boyutunu ve plastisite ayarını kullanır; yalnızca entegrasyon zaman adımı değiştirilir.
- Toplam spike, son sinaptik ağırlık ve dört yazılım grubunun özet metrikleri referans çalışmayla karşılaştırılır.
- Aynı zaman adımının tekrarında farkların sıfır olması deterministik tekrarlanabilirlik kontrolüdür.
- Farkların küçük olması tek başına sayısal yakınsamayı kanıtlamaz. Bu araç yakınsama kararı, istatistiksel anlamlılık veya biyolojik doğrulama iddiasında bulunmaz.
- Tüm sonuçlar yazılım modelinin sayısal hassasiyet tanımlamasıdır; gerçek kedi fizyolojisi veya davranışı ölçümü değildir.

## Etap 30 — sinir ağı deney çıktısı bütünlük denetimi

`brain/original/cat-neuron-experiment-result-audit.js`, Etap 27 deney sonuçlarını araştırma karşılaştırmalarında kullanmadan önce iç tutarlılık açısından denetler.

Örnek:
```js
import { runCatNeuronExperiment } from "./brain/original/cat-neuron-experiment-protocols.js";
import { auditCatNeuronExperimentResult } from "./brain/original/cat-neuron-experiment-result-audit.js";

const result = runCatNeuronExperiment("brief_play_drive");
const audit = auditCatNeuronExperimentResult(result);
console.log(audit.valid, audit.errors);
```

- Zaman damgalarının sırasını ve protokol süresini kontrol eder.
- Kümülatif spike sayaçlarını, grup ölçümlerini ve son özetleri çapraz denetler.
- Sinaptik ağırlık, kuyruk sayısı, sürüş girdileri ve sayısal değerler için yazılım sınırlarını denetler.
- Bozulmuş veya elle değiştirilmiş sonuçları hata kodlarıyla işaretler; kaynak sonucu değiştirmez.
- Bu denetim yazılım çıktısının iç tutarlılığını kontrol eder. Kedi fizyolojisinin doğruluğunu veya biyolojik gerçekçiliği kanıtlamaz.



## Etap 31 — birleşik deney doğrulama paketi

`brain/original/cat-neuron-experiment-suite.js`, kayıtlı yazılım deneylerini tek çağrıda çalıştırır. Her deneyin çıktısı Etap 30 bütünlük denetiminden geçirilir; sürülen protokoller ortak zaman penceresinde temel protokolle karşılaştırılır; isteğe bağlı olarak her protokol için Etap 29 zaman-adımı duyarlılık denetimi üretilir. Varsayılan paket dört protokolü ve her protokolün üç alternatif zaman-adımını kapsar.

Bu paket tekrar üretilebilir yazılım kalite kontrolüdür. Duyarlılık sonuçları yakınsama kanıtı değildir; karşılaştırmalar istatistiksel anlamlılık testi değildir. Hiçbir çıktı gerçek kedi fizyolojisi, davranışı, öğrenmesi veya bilinci hakkında doğrulama sayılmaz. Biyolojik doğrulama yapılmamıştır ve parametreler kedi ölçümlerine kalibre edilmemiştir.


## Etap 32 — deney paketi bütünlük denetimi

`brain/original/cat-neuron-experiment-suite-audit.js`, Etap 31 paketini bir bütün olarak denetler: protokol manifesti, deney anahtarları ve gömülü kimlikler, kayıtlı sonuç denetimleri, ortak ayarlar, temel deney karşılaştırmaları, zaman-adımı raporları ve özet sayaçları çapraz kontrol edilir. Bozuk veya eksik alanlar hata kodlarıyla raporlanır; kaynak paket değiştirilmez.

Bu denetim yalnızca yazılım paketinin iç tutarlılığını kontrol eder. Kedi biyolojisini, gerçek davranışı, öğrenmeyi, bilinci veya sayısal yakınsamayı doğrulamaz.


## Etap 33 — kayıtlı deney girdisi ve protokol kaynak izi denetimi

`brain/original/cat-neuron-protocol-provenance-audit.js`, her deney sonucundaki protokol kimliğini, başlığını, açıklamasını, süresini ve tüm uyarıcı aralıklarını kayıtlı protokol kataloğuyla karşılaştırır. Ayrıca çalıştırma zaman adımı, örnekleme aralığı, plastisite ayarı ve yazılım-only kanıt etiketlerini denetler.

Örnek:
```js
import { runCatNeuronExperiment } from "./brain/original/cat-neuron-experiment-protocols.js";
import { auditCatNeuronProtocolProvenance } from "./brain/original/cat-neuron-protocol-provenance-audit.js";

const result = runCatNeuronExperiment("brief_play_drive");
const audit = auditCatNeuronProtocolProvenance(result);
console.log(audit.valid, audit.errors);
```

- Uyarıcıların başlangıç/bitiş zamanları, grup sürüşleri ve duyusal kanal değerleri kayıtlı protokolle birebir karşılaştırılır.
- Sonradan değiştirilmiş veya eklenmiş girdiler hata olarak işaretlenir.
- Denetim kaynak deney sonucunu değiştirmez.
- Bu kontrol kayıtlı yazılım girdilerinin izlenebilirliğini doğrular; protokolün biyolojik olarak doğru olduğunu veya kedi davranışını temsil ettiğini kanıtlamaz. Biyolojik doğrulama yapılmamıştır.


## Etap 34 — deterministik deney tekrar üretilebilirliği denetimi

`brain/original/cat-neuron-reproducibility-audit.js`, kayıtlı protokol girdileri önce Etap 33 denetiminden geçtikten sonra aynı protokolü, zaman adımını, örnekleme aralığını ve plastisite ayarını yeniden çalıştırır. İlk sonuç ile yeni çalışmanın kanonik içerikleri karşılaştırılır; farklı alanlar sınırlı bir fark listesiyle raporlanır.

Örnek:
```js
import { runCatNeuronExperiment } from "./brain/original/cat-neuron-experiment-protocols.js";
import { verifyCatNeuronExperimentReproducibility } from "./brain/original/cat-neuron-reproducibility-audit.js";

const result = runCatNeuronExperiment("brief_play_drive");
const audit = verifyCatNeuronExperimentReproducibility(result);
console.log(audit.reproducible, audit.differences);
```

- Kayıtlı protokol girdisi değişmişse tekrar çalıştırma engellenir.
- Aynı ayarlarla yeni bir yazılım simülasyonu çalıştırılır ve tam sonuç karşılaştırılır.
- FNV-1a 32-bit özeti yalnızca hızlı, çakışma olasılığı bulunan ve kriptografik olmayan bir kontrol toplamıdır; güvenlik veya dosya kimliği kanıtı değildir.
- Tam eşleşme yalnızca bu yazılım uygulamasının aynı ayarlarla deterministik tekrarını gösterir. Biyolojik tekrar üretilebilirlik, kedi fizyolojisi, davranış veya bilinç doğrulaması değildir.

## Etap 35 — deney paketinin tamamında deterministik tekrar denetimi

`brain/original/cat-neuron-suite-reproducibility-audit.js`, Etap 31 deney paketinin bütünlüğünü önce Etap 32 denetiminden geçirir. Paket geçerliyse her kayıtlı protokolü, kendi kayıtlı zaman adımı, örnekleme aralığı ve plastisite ayarlarıyla yeniden çalıştırıp Etap 34 denetimini uygular.

- Paket bütünlük denetimi başarısızsa hiçbir protokol yeniden çalıştırılmaz; rapor bunu engellenmiş olarak belirtir.
- Her protokol için tekrar eşleşmesi, çıktı uyuşmazlığı veya kaynak/protokol nedeniyle engellenme ayrı raporlanır.
- Özet sayaçları toplam protokol, tam eşleşme, uyuşmazlık ve engellenen çalışmaları gösterir.
- Kaynak deney paketi değiştirilmez.
- Bu, yazılım uygulamasının deterministik tekrar edilebilirlik kontrolüdür. Kedi beyninin biyolojik doğruluğunu, gerçek davranışı, öğrenmeyi, bilinci veya biyolojik tekrar üretilebilirliği kanıtlamaz. Biyolojik doğrulama yapılmamıştır.

## Etap 36 — bağımsız deney paketlerini karşılaştırma

`brain/original/cat-neuron-suite-pair-comparison.js`, aynı kayıtlı yapılandırmayla ayrı zamanlarda üretilmiş iki Etap 31 deney paketini karşılaştırır.

Örnek kullanım:
```js
import { runCatNeuronExperimentSuite } from "./brain/original/cat-neuron-experiment-suite.js";
import { compareCatNeuronExperimentSuites } from "./brain/original/cat-neuron-suite-pair-comparison.js";

const reference = runCatNeuronExperimentSuite({ includeSensitivity: false });
const candidate = runCatNeuronExperimentSuite({ includeSensitivity: false });
const report = compareCatNeuronExperimentSuites(reference, candidate);
console.log(report.identical, report.protocolComparisons);
```

- Her iki paket önce bağımsız bütünlük denetiminden, ardından deterministik tekrar denetiminden geçmelidir.
- Protokol listesi, zaman adımı, örnekleme aralığı, plastisite ve duyarlılık ayarları birebir aynı değilse karşılaştırma engellenir.
- Eşleşmeyen protokoller için farklı alan yolları raporlanır; rapor başına protokolde en fazla 50 fark gösterilir.
- Kaynak paketler değiştirilmez.
- Bu araç iki yazılım çıktısını karşılaştırır; biyolojik ölçüm, kedi davranışı, öğrenme, bilinç, istatistiksel anlamlılık veya biyolojik tekrar üretilebilirlik kanıtı değildir. Biyolojik doğrulama yapılmamıştır.

## Etap 37 — kronolojik deney paketi geçmişi

`brain/original/cat-neuron-suite-history-analysis.js`, farklı tarihlerde kaydedilmiş deney paketlerini kronolojik sırada ve komşu kayıtlar arasında karşılaştırır.

Örnek kullanım:
```js
import { runCatNeuronExperimentSuite } from "./brain/original/cat-neuron-experiment-suite.js";
import { analyzeCatNeuronSuiteHistory, CAT_NEURON_SUITE_HISTORY_SCHEMA } from "./brain/original/cat-neuron-suite-history-analysis.js";

const history = {
  schema: CAT_NEURON_SUITE_HISTORY_SCHEMA,
  snapshots: [
    { id: "run-1", recordedAt: "2026-12-01T10:00:00.000Z", suite: runCatNeuronExperimentSuite({ includeSensitivity: false }) },
    { id: "run-2", recordedAt: "2026-12-02T10:00:00.000Z", suite: runCatNeuronExperimentSuite({ includeSensitivity: false }) }
  ]
};
const report = analyzeCatNeuronSuiteHistory(history);
console.log(report.summary, report.comparisons);
```

- Kayıt zamanları ve kimlikleri kullanıcı/veri sağlayıcı tarafından verilmelidir; araç zaman veya gözlem uydurmaz.
- Zaman damgaları kanonik ISO 8601 UTC biçiminde ve artan sırada olmalıdır.
- Her paket bütünlük denetiminden geçmelidir; komşu paketler Etap 36 karşılaştırmasına tabi tutulur.
- Yapılandırma farkları karşılaştırmayı engeller; farklı ayarlar tek bir değişim serisi gibi yorumlanmaz.
- Kaynak kayıtlar değiştirilmez. Sonuçlar yalnızca yazılım çıktılarının kronolojik karşılaştırmasıdır; biyolojik değişim, öğrenme, hafıza, davranış veya sağlık göstergesi değildir.


## Etap 38 — deney kalite raporu

`brain/original/cat-neuron-experiment-quality-report.js`, deney paketinin kalite durumunu tek raporda toplar.

Örnek:
```js
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { createCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report.js";

const suite = runCatNeuronExperimentSuite();
const report = createCatNeuronExperimentQualityReport(suite);
console.log(report.summary);
```

- Her protokol için çıktı bütünlüğü, deterministik yeniden çalıştırma ve zaman-adımı duyarlılığı ayrı ayrı raporlanır.
- Bozuk deney paketi raporlamadan önce engellenir; kaynak paket değiştirilmez.
- Zaman-adımı testlerinin bulunması yakınsama kanıtı olarak gösterilmez.
- Tek bir biyolojik güvenilirlik puanı üretilmez. Biyolojik doğrulama, kedi fizyolojisine kalibrasyon ve istatistiksel anlamlılık hâlâ yapılmamıştır.


## Etap 39 — deney kalite raporu bütünlük denetimi

`brain/original/cat-neuron-experiment-quality-report-audit.js`, saklanan bir Etap 38 raporunu kaynak deney paketi üzerinden yeniden üretir ve kanonik içerikle karşılaştırır.

Örnek:
```js
import { runCatNeuronExperimentSuite } from "./brain/original/cat-neuron-experiment-suite.js";
import { createCatNeuronExperimentQualityReport } from "./brain/original/cat-neuron-experiment-quality-report.js";
import { auditCatNeuronExperimentQualityReport } from "./brain/original/cat-neuron-experiment-quality-report-audit.js";

const suite = runCatNeuronExperimentSuite({ includeSensitivity: false });
const report = createCatNeuronExperimentQualityReport(suite);
const audit = auditCatNeuronExperimentQualityReport(suite, report);
console.log(audit.valid, audit.errors);
```

- Rapor özeti veya protokol durumları sonradan değiştirilirse fark edilir.
- Biyolojik güvenilirlik puanının null kalması ve biyolojik doğrulamanın yapılmadığı etiketi ayrıca denetlenir.
- Kaynak deney paketi ve rapor değiştirilmez.
- Bu yalnızca yazılım kalite raporunun kaynak paketle tutarlılığını doğrular; biyolojik doğruluk kanıtı değildir.


## Etap 40 — kalite raporlarının kronolojik geçmişi

`brain/original/cat-neuron-quality-report-history.js`, farklı zamanlarda kaydedilmiş ve kaynak deney paketine karşı bütünlük denetiminden geçmiş kalite raporlarını karşılaştırır.

Örnek:
```js
import { runCatNeuronExperimentSuite } from "./cat-neuron-experiment-suite.js";
import { createCatNeuronExperimentQualityReport } from "./cat-neuron-experiment-quality-report.js";
import { analyzeCatNeuronQualityReportHistory, CAT_NEURON_QUALITY_HISTORY_SCHEMA } from "./cat-neuron-quality-report-history.js";

function snapshot(id, recordedAt) {
  const suite = runCatNeuronExperimentSuite({ includeSensitivity: false });
  return { id, recordedAt, suite, report: createCatNeuronExperimentQualityReport(suite) };
}
const history = {
  schema: CAT_NEURON_QUALITY_HISTORY_SCHEMA,
  snapshots: [
    snapshot("run-1", "2026-12-01T10:00:00.000Z"),
    snapshot("run-2", "2026-12-02T10:00:00.000Z")
  ]
};
console.log(analyzeCatNeuronQualityReportHistory(history));
```

- Her rapor önce Etap 39 ile kendi kaynak paketine karşı doğrulanır.
- Yalnızca aynı deney yapılandırmasına sahip ardışık kayıtlar karşılaştırılır; ayarlar değişmişse sayısal fark üretilmez.
- Raporlanan farklar yalnızca yazılım kalite kontrol sayaçlarıdır; biyolojik gelişme, öğrenme veya davranış değişimi anlamına gelmez.
- Bu modül kalite raporlarını saklamaz veya otomatik zaman damgası eklemez; geçmiş kayıtlarını çağıran uygulama sağlamalıdır.
- Tarih ve kayıt kimlikleri veri sağlayıcı tarafından verilmelidir; kaynak kayıtlar değiştirilmez.


## Etap 41 — kronolojik geçmiş analizi bütünlük denetimi

`brain/original/cat-neuron-quality-report-history-audit.js`, Etap 40 geçmiş analizini özgün anlık kayıtları kullanarak yeniden üretir ve saklanan analizle karşılaştırır.

Örnek:
```js
import { analyzeCatNeuronQualityReportHistory } from "./brain/original/cat-neuron-quality-report-history.js";
import { auditCatNeuronQualityReportHistory } from "./brain/original/cat-neuron-quality-report-history-audit.js";

const analysis = analyzeCatNeuronQualityReportHistory(history);
const audit = auditCatNeuronQualityReportHistory(history, analysis);
console.log(audit.valid, audit.errors);
```

- Karşılaştırma farkları, özet sayaçları ve uyumluluk işaretleri kaynak geçmişten yeniden hesaplanır.
- Değiştirilmiş analizler ve biyolojik doğrulama iddiaları yakalanır.
- Geçerli ve engellenmiş analiz çıktıları denetlenebilir; kaynak geçmiş ve analiz değiştirilmez.
- Bu kontrol yalnızca yazılım raporu bütünlüğüdür; biyolojik doğrulama değildir.


## Etap 42 — pose köprüsünde zaman sırası güvenliği

`site/cat-pose-brain-bridge.js`, aynı takip edilen özneye ait karelerin zaman damgalarını artık artan sırada kabul eder.

- Yinelenen veya daha eski zaman damgalı kare reddedilir; beyin uyarımı yapılmaz.
- Reddedilen kare, son kabul edilen zaman/konum temelini geriye almaz.
- İzin verilen zaman aralığından daha büyük boşlukta yeni temel alınır; bu boşluk hareket olarak yorumlanmaz.
- Her öznenin zaman çizgisi ayrı tutulur; sayaçlar test edilebilir.
- Bu köprü yalnızca 2B görüntü hareketinden sınırlı bir görsel girdi üretir. Duygu, niyet, gerçek sinir etkinliği veya biyolojik kedi davranışı çıkarımı yapmaz.


## Etap 43 — normalize edilmiş poz verisini görsel girdiye bağlama

`site/cat-pose-brain-bridge.js` artık `tools/convert_crcd_pose.py` çıktısındaki kayıtları doğrudan `ingestPoseRecord()` ile kabul eder.

- Gövde merkezi, mevcut omuz ve kalça merkezlerinin ortalamasından hesaplanır; yalnızca biri varsa o kullanılır.
- Gövde işaretleri yoksa kayıt reddedilir; konum tahmin edilmez.
- `mean_visible_confidence` geçerli 0–1 aralığında değilse kayıt reddedilir.
- Görsel girdi şiddeti, poz güveniyle çarpılarak düşük güvenli karelerin etkisi azaltılır.
- Kayıt kimliği sonuçta korunur; doğrudan merkez gönderen eski `ingest()` çağrıları geriye dönük uyumludur.

Bu bağlantı yalnızca 2B poz hareketini basit görsel girdi yoğunluğuna dönüştürür. Güven puanı, anotasyon kalitesine ilişkin bir işarettir; biyolojik kesinlik, duygu veya niyet ölçümü değildir.


## Etap 44 — poz koordinat sistemi doğrulaması

`ingestPoseRecord()` artık dönüştürücü çıktısının `image-normalized-0-to-1` koordinat sistemini açıkça bildirmesini ister.

- Omuz/kalça merkezleri yalnızca 0–1 aralığındaki normalize görüntü koordinatlarıysa kabul edilir.
- Görüntü sınırları dışındaki veya bozuk landmark değerleri beyin girdisine ulaşmadan reddedilir.
- Desteklenmeyen koordinat sistemleri reddedilir; piksel koordinatları normalizeymiş gibi yorumlanmaz.
- 0 ve 1 sınır değerleri geçerlidir.
- Reddedilen kayıtlar özne hareket geçmişini değiştirmez.

Bu denetim, veri biçimi ve koordinat güvenliğidir; gerçek 3B konum veya biyolojik doğruluk sağlamaz.


## Etap 45 — sıralı poz paketi işleme ve özet raporu

`CatPoseBrainBridge.ingestPoseRecords(records)`, dönüştürücüden gelen normalize poz kayıtlarını tek çağrıda, verilen sırayı koruyarak işler.

- Her kayıt için ayrı kabul/ret sonucu döndürür; kayıtların sırası değiştirilmez.
- Toplam, kabul edilen, reddedilen ve hareket hesabı yapılabilen kayıt sayıları raporlanır.
- Pakette görülen özne kimlikleri sıralı ve tekrarsız listelenir.
- Bozuk koordinat sistemli kayıt reddedilirken diğer geçerli kayıtlar işlenmeye devam eder.
- Boş paket sıfır sayaçlı rapor verir; dizi olmayan girdi açık bir `TypeError` üretir.

Bu rapor yalnızca veri aktarımının yazılımsal özetidir. Hareket adayı sayısı, biyolojik davranış veya sinirsel aktivite kanıtı değildir.


## Etap 45 — pose veri partisi rapor denetimi

`site/cat-pose-batch-audit.js`, Etap 43'teki `ingestPoseRecords()` çıktısını yapısal olarak denetler. Toplam/kabul/red/hareket sayaçlarını, benzersiz özne özetini, sonuç durumlarını, ret nedenlerini ve kabul edilen görsel girdilerin 0–1 aralığını yeniden kontrol eder.

- Rapor sayaçları sonuç kayıtlarıyla uyuşmuyorsa denetim başarısız olur.
- Kabul edilen girdilerde görsel yoğunluk 0–1 dışında olamaz.
- Reddedilen girdilerde açıklayıcı neden kodu bulunmalıdır.
- Bu denetim yalnızca rapor bütünlüğünü kontrol eder; poz tahmininin, davranış etiketinin veya biyolojik yorumun doğruluğunu kanıtlamaz.
- Kaynak rapor değiştirilmez.


## Etap 46 — kaynak kayıt kimliği tekilliği

Etap 45'teki `auditPoseBatchReport()`, kabul edilmiş poz kayıtlarının `recordId` alanlarını da denetler. Aynı kaynak kayıt kimliği bir partide birden fazla kabul edilmiş sonuçta görünürse `duplicate-accepted-record-id` hatası üretir.

- Yalnızca kabul edilmiş sonuçların kimlikleri karşılaştırılır.
- Kimliği olmayan sonuçlar bu tekillik kontrolüne dahil edilmez.
- Reddedilmiş kayıtlar kabul edilmiş kaynak veriyi çoğaltmış sayılmaz.
- Bu kontrol kayıt kimliği bütünlüğünü denetler; poz tahmininin veya davranış yorumunun doğruluğunu kanıtlamaz.


## Etap 47 — kaynak kimliklerinin zorunlu tutulması

`tools/convert_crcd_pose.py`, her poz kaydı için boş olmayan `record_id` veya `image_id` ile `subject_id` veya `cat_id` ister. Kimliği olmayan kayıtlar artık sessizce `unknown` etiketiyle dönüştürülmez. `site/cat-pose-batch-audit.js` de kabul edilmiş her sonucun boş olmayan `recordId` taşımasını denetler.

- Kaynak kare kimliği ve takip edilen özne kimliği eksikse dönüştürme açık hata verir.
- Kabul edilmiş poz sonucu kaynak kayıt kimliği taşımıyorsa parti denetimi başarısız olur.
- Bu, izlenebilirlik ve veri ilişkilendirme kontrolüdür; özne kimliğinin gerçek dünyadaki hayvanı doğruladığı veya poz etiketinin doğru olduğu anlamına gelmez.


## Etap 48 — kare kimliği ve kedi kimliğini birlikte değerlendirme

Etap 46'daki tekillik denetimi, aynı görüntü karesinde birden fazla kedinin bulunabileceği gerçeğini dikkate alacak şekilde düzeltildi. Artık kabul edilmiş kayıtlar yalnızca `recordId` ve `subjectId` ikilisi birlikte aynıysa yinelenmiş sayılır.

- Aynı kaynak kare kimliğinin iki farklı takip edilen özne için kullanılması geçerlidir.
- Aynı kaynak kare ve aynı özne ikilisinin bir partide iki kez kabul edilmesi hata üretir.
- Bu kontrol veri ilişkilendirme tutarlılığıdır; özne takibinin gerçek hayattaki kedi kimliğini doğru belirlediğini kanıtlamaz.


## Etap 49 — poz paketlerinde çift beyin girdisini engelleme

`CatPoseBrainBridge.ingestPoseRecords()`, aynı pakette aynı `recordId + subjectId` ikilisi için yalnızca ilk başarılı kaydı kabul eder.

- Aynı kaynak kare ve aynı takip edilen özne ikinci kez gelirse tekrar reddedilir; ikinci beyin uyarımı yapılmaz.
- Aynı kaynak karede farklı takip edilen özneler ayrı kayıtlar olarak kabul edilir.
- Geçersiz bir kayıt kimlik çiftini rezerve etmez; ardından gelen geçerli kayıt işlenebilir.
- Tekil `ingest()` ve `ingestPoseRecord()` çağrılarının mevcut davranışı korunur.

Bu koruma yalnızca parti içindeki tekrarları önler; farklı partiler arasında kalıcı tekrar takibi veya gerçek hayvan kimliği doğrulaması sağlamaz.


## Etap 50 — farklı veri paketleri arasında kaynak kare tekrarını engelleme

CatPoseBrainBridge, başarılı biçimde işlediği recordId + subjectId çiftlerini aynı köprü örneğinin yaşam süresi boyunca izler.

- Aynı kaynak kare ve aynı takip edilen özne sonraki bir ingestPoseRecords() çağrısında tekrar gelirse reddedilir; ikinci beyin uyarımı yapılmaz.
- Aynı kare kimliği farklı özneler için ayrı ayrı kabul edilir.
- reset(subjectId) yalnızca seçilen öznenin zaman ve kaynak-kare geçmişini temizler.
- reset() tüm öznelerin geçmişini temizler.
- Yalnızca başarıyla işlenmiş kayıtlar tekrar kayıt defterine eklenir.

Kayıt defteri kalıcı disk/veritabanı saklaması değildir; sayfa/köprü örneği yeniden oluşturulursa geçmiş sıfırlanır. Bu özellik, kayıt kimliğinin veri kaynağında tutarlı olduğunu varsayar ve gerçek hayvan kimliği doğrulamaz.



## Etap 51 — kaynak kayıt geçmişi için bellek sınırı

`CatPoseBrainBridge` artık yinelenen kaynak kayıt kimliklerini sınırsız saklamaz. `maxTrackedSourceRecords` seçeneği varsayılan olarak 10.000, izin verilen aralıkta 1–100.000 kayıt olacak şekilde sınırlandırılmıştır.

- Sınır tüm takip edilen özneler arasında ortaktır; en eski başarılı kayıt kimliği önce çıkarılır (FIFO).
- Sınırdan çıkarılmış eski bir kare/özne çifti daha sonra yeniden gelirse tekrar kabul edilebilir. Bu, bellek sınırının açık takasıdır; kalıcı veya sınırsız tekrar engelleme değildir.
- `reset(subjectId)` yalnızca ilgili öznenin kayıtlarını temizler; `reset()` tüm geçmişi ve sayaçları temizler.
- Sıfırlama sonrasında kuyrukta kalan eski işaretçiler temizlenir; aynı kimlik yeniden eklendiğinde eski kuyruk girdisi yeni kaydı silemez.
- Sınır geçersizse köprü kurulurken açık `RangeError` üretilir.

Bu özellik yalnızca uygulamanın bellek kullanımını sınırlar. Veri kaynağı kimliklerinin kalitesini, gerçek hayvan kimliğini veya davranış etiketlerinin biyolojik doğruluğunu doğrulamaz.


## Etap 52 — kaynak kayıt geçmişi çalışma zamanı raporu

`CatPoseBrainBridge.getSourceRecordHistoryReport()` çağrısı, yinelenen kaynak kare/özne geçmişinin o anki bellek durumunu salt-okunur bir rapor olarak sunar.

- Şema: `digicat-pose-source-history-report-1.0`
- Takip edilen kayıt sayısı, sınır, kullanım oranı, özne sayısı ve FIFO çıkarma sayısı raporlanır.
- İç harita sayısı ile kuyruktaki etkin kayıtlar karşılaştırılır; tutarsızlıklar `issues` alanında belirtilir.
- Rapor ve `issues` dizisi dondurulmuş olarak döndürülür; köprü iç durumunu değiştirmez.
- `reset()` tüm geçmişi ve çıkarma sayacını sıfırlar; `reset(subjectId)` yalnızca ilgili öznenin geçmişini temizler.

Bu rapor yazılımın kendi bellek/kayıt defteri tutarlılığını denetler; veri etiketlerinin veya biyolojik yorumların doğruluğunu ölçmez.


## Etap 53 — kaynak kayıt geçmişi anlık görüntülerini dışa aktarma ve karşılaştırma

`site/cat-pose-source-history-snapshots.js`, Etap 52 çalışma zamanı raporunu dışa aktarılabilir JSON anlık görüntüsüne dönüştürür.

Örnek:
```js
import { CatPoseBrainBridge } from "./site/cat-pose-brain-bridge.js";
import {
  createCatPoseSourceHistorySnapshot,
  exportCatPoseSourceHistorySnapshot,
  compareCatPoseSourceHistorySnapshots
} from "./site/cat-pose-source-history-snapshots.js";

const bridge = new CatPoseBrainBridge(brain);
const first = createCatPoseSourceHistorySnapshot(bridge.getSourceRecordHistoryReport(), {
  snapshotId: "capture-001",
  capturedAt: "2026-12-08T12:00:00.000Z"
});
const json = exportCatPoseSourceHistorySnapshot(first);
// json metnini uygulamanın kendi dosya indirme/saklama katmanına aktar.

const comparison = compareCatPoseSourceHistorySnapshots(first, laterSnapshot);
console.log(comparison);
```

- Her anlık görüntü benzersiz bir kayıt kimliği ve sağlayıcı tarafından verilen kanonik ISO 8601 UTC zaman damgası ister; araç kendi zamanını uydurmaz.
- Dışa aktarma öncesinde şema, sayaçlar, kullanım oranı ve bütünlük işaretleri denetlenir. FNV-1a parmak izi yanlışlıkla değişen içeriği yakalamaya yardımcı olur; kriptografik imza veya kötü niyetli değişikliğe karşı güvenlik garantisi değildir.
- İki görüntü yalnızca zamanları artan, kimlikleri farklı ve bellek sınırları aynıysa karşılaştırılır.
- Farklar yalnızca kayıt defteri sayaçlarıdır: takip edilen kayıt, özne, kuyruk girdisi ve FIFO çıkarma sayıları.
- JSON metni döndürülür; otomatik dosya indirme, kalıcı saklama veya bulut yükleme yapılmaz.
- Bu kayıtlar yazılımın bellek/kayıt defteri durumunu izler; biyolojik öğrenme, davranış, duygu veya sinirsel gelişim ölçmez.


## Etap 57 — bölgeler arası bağlantı kanıt kaydı

`brain/original/cat-region-connectivity-evidence.js`, kedi DTI beyaz cevher atlasında listelenen makroskopik yolları kaynaklarıyla kaydeder. DTI/tractography tek başına yolun iki anatomik uç noktasını, sinaptik bağlantıyı veya bilgi akış yönünü kanıtlamadığından uç bölgeler ve yön `null`/belirlenmemiş bırakılır. Bu nedenle kayıtlar gerçek bir bölge-bölge connectome kenarı gibi sunulmaz; denetleyici kaynak, yol sınıfı, benzersiz kimlik ve kanıt sınırlarını kontrol eder.


## Etap 58 — model bağlantı varsayımları ve kanıt uyumluluğu

`brain/original/cat-model-pathway-compatibility-audit.js`, mevcut 12 yazılım yolunu kedi DTI atlası kayıtlarının kanıt çözünürlüğüyle karşılaştırır. `eat/play/rest/explore` uçları anatomik bölge değildir; DTI kayıtlarında da bu sürümde kesin bölgesel uç noktalar bulunmadığından yollar biyolojik olarak doğrulanmış kenar sayılmaz. Denetim, eşleşme uydurmak yerine model varsayımlarını ve eksik kanıt gereksinimlerini raporlar.


## Etap 59 — kaynaklı anatomik yol açıklamaları

`brain/original/cat-region-endpoint-evidence.js`, Johnson et al. (2020) kedi DTI makalesinde açıkça tarif edilen makroskopik yol bölgelerini ayrı bir kanıt kaydı olarak tutar. Kayıt; forniks (mammiller cisimler–hipokampus), kortikospinal yol (frontoparietal korteks–omurilik), unsinat fasikül (rostral temporal lob–orbitofrontal korteks), korona radiata (talamus–serebral korteks) ve diğer tarif edilmiş yolları kapsar.

- Makale sekiz yetişkin kedinin in-vivo DTI verisini ve 151 CATLAS bölgesine dayalı yapısal connectome oluşturma yöntemini bildirir.
- Kayıt, makaledeki yol açıklamalarını bölge düzeyinde özetler; her CATLAS parseli için ayrı kenar veya yönlü sinyal akışı üretmez.
- Dört beyincik yolu, makaledeki ayrı adlarıyla kaydedilir; eski atlas kaydındaki genel `cerebellar_tracts` ailesiyle ilişkilidir.
- Bağlantı gücü, sinaps sayısı ve yönlü nöral bilgi akışı uydurulmaz.
- Bu kaynak kayıt denetimi biyolojik doğrulama değildir; yalnızca verinin makale açıklamasıyla izlenebilirliğini denetler.

Kaynak: Johnson et al. (2020), [Frontiers in Neuroanatomy](https://doi.org/10.3389/fnana.2020.00001).


## Etap 60 — connectome matrisi içe aktarma denetimi

`tools/audit_connectome_matrix.py`, kaynak dosyası bulunduğunda 151×151 kedi yapısal bağlantı matrisini JSON veya etiketli CSV biçiminde denetlemek için eklendi. Denetim; düğüm sayısı ve etiket benzersizliği, matris boyutu, sayısal/sonlu değerler, negatif değerler ve simetriyi kontrol eder. Köşegen değerlerini otomatik değiştirmez; sıfır olmayan köşegenleri uyarı olarak raporlar.

**Veri erişimi notu:** Cornell'in CC0 veri kaydında görünür dosya listesi README, popülasyon haritaları, beyaz cevher maske arşivi ve tractography dosyalarını içeriyor. Kayıt sayfasında 151×151 bağlantı matrisi ayrı bir indirme dosyası olarak listelenmiyor. Makale 151 bölge düğümlü, 2 milyon izli tractogram ve SIFT2 ağırlıklarından oluşturulmuş connectome tarif ediyor; ancak gerçek matris dosyası elde edilip doğrulanmadan DIGI-CAT'a aktarılmış gibi sunulmayacak.

Komut örneği:
`python tools/audit_connectome_matrix.py connectome.json --expected-nodes 151 --output audit-report.json`

JSON şeması: `digicat-connectome-matrix-1.0`; rapor şeması: `digicat-connectome-matrix-audit-1.0`. Testlerde küçük sentetik matrisler kullanılır; bunlar kedi biyolojik verisi değildir.

Kaynaklar:
- Johnson et al. (2020), [makale](https://doi.org/10.3389/fnana.2020.00001).
- Johnson et al. (2019), [Cornell CC0 veri kaydı](https://doi.org/10.7298/X48W3BHQ.2).


## Etap 61 — yayımlanmış connectome kaynağı ve veri erişilebilirliği denetimi

`brain/original/cat-connectome-source-evidence.js`, Johnson et al. (2020) makalesinin bildirdiği kedi yapısal connectome'unu ve Cornell veri kaydında gerçekten listelenen dosyaları birbirinden ayırır.

- Makale, sekiz yetişkin kediden elde edilen in-vivo DTI verisiyle, 2 milyon streamline ve SIFT2 ağırlıkları kullanılarak 151 CATLAS düğümlü ağırlıklı/yönsüz bir bağlantı matrisi oluşturulduğunu bildirir.
- Bağlantı ağırlıkları, kaynakta seed ve target bölgelerinin voxel toplamlarına göre normalize edilmiştir.
- Makaledeki Figure 5 matrisi görsel olarak sunar. Görselden piksel renkleriyle sayısal kenar ağırlığı türetilmez.
- Supplementary Table S1 bölge etiketi ve lobar parselasyonun yanında betweenness centrality, degree, clustering coefficient ve strength gibi düğüm düzeyi ölçümleri verir. Bu tablo 151×151 çiftli kenar matrisi değildir.
- Cornell CC0 kaydının doğrulanmış görünür dosya listesi README, population maps, WM tract masks ve WM tract tractography arşivlerinden oluşur. Ayrı bir sayısal 151×151 matris dosyası bu listede tanımlanmamıştır.
- Denetim hiçbir bağlantı ağırlığı üretmez veya içe aktarılmış gibi göstermez. Gerçek matris dosyası bulunana kadar `importedIntoProject: false` kalır.

Denetim raporu şeması: `digicat-connectome-source-audit-1.0`. Bu kaynak erişilebilirliği/iddia tutarlılığı denetimidir; biyolojik doğrulama değildir.

Kaynaklar: [Johnson et al. (2020) makalesi](https://doi.org/10.3389/fnana.2020.00001); [Cornell CC0 veri kaydı](https://doi.org/10.7298/X48W3BHQ.2).

## Etap 62 — connectome düğüm ölçümleri denetimi

`tools/audit_connectome_node_metrics.py`, Johnson et al. (2020) Supplementary Table S1 biçimindeki bölge bazlı ölçümleri JSON veya CSV olarak denetler. Zorunlu alanlar bölge kimliği/etiketi, lobar parselasyon, betweenness centrality, degree, clustering coefficient ve strength değerleridir.

- Bölge kimliklerinin benzersizliği, eksik etiketler ve kaynak kimliği kontrol edilir.
- Sayısal değerlerin sonlu ve geçerli aralıkta olması denetlenir; degree tam sayı, clustering coefficient 0–1 aralığında olmalıdır.
- Beklenen satır sayısı yalnızca açıkça `--expected-rows` ile verilirse kontrol edilir; Supplementary Table S1'in satır kapsamı doğrulanmadan 151 varsayılmaz.
- Bu veri düğüm başına özet ölçümlerdir; 151×151 kenar ağırlığı matrisi değildir.
- Test verileri sentetiktir. Gerçek Supplementary Table S1 dosyası bu etapta projeye aktarılmış değildir.

JSON şeması: `digicat-connectome-node-metrics-1.0`; rapor şeması: `digicat-connectome-node-metrics-audit-1.0`.

Örnek:
`python tools/audit_connectome_node_metrics.py node-metrics.csv --output node-metrics-audit.json`

## Etap 63 — kaynak bölge numaralarını CATLAS ile eşleştirme kapısı

Makalenin resmi sayfası Supplementary Table S1 bağlantısını doğrular; tabloda kaynak bölge numarası, etiket, lobar parselasyon ve düğüm ölçümleri bulunduğu belirtilir. Ancak S1 dosyasının kendisi henüz projeye indirilip satır satır doğrulanmış değildir. [Makale ve ek materyal bağlantısı](https://www.frontiersin.org/journals/neuroanatomy/articles/10.3389/fnana.2020.00001/full#supplementary-material).

`brain/original/cat-connectome-catlas-crosswalk.js`, daha sonra elde edilecek S1 satırlarının açıkça sağlanan CATLAS voxel etiketiyle eşleşmesini denetler. Kaynak bölge numarası, CATLAS voxel değeri, etiket, yarıküre ve lobar parselasyon ayrı alanlar olarak istenir. Etiket ve yarıküre CATLAS.txt tablosuyla tam eşleşmelidir; otomatik tahmin yapılmaz.

- Tekrarlanan kaynak bölge numaraları ve CATLAS voxel değerleri reddedilir.
- Bilinmeyen voxel değerleri ve yanlış etiket/yarıküre eşleşmeleri reddedilir.
- Beklenen satır sayısı varsayılan değildir; doğrulanmış kaynak kapsamı olmadan 151 satır varsayılmaz.
- Bu etapta gerçek S1 dosyası alınmadı ve gerçek çapraz eşleme oluşturulmadı; test fikstürleri sentetiktir.
- CATLAS'ın mevcut etiket tablosunda 155 voxel etiketi bulunması, makalede connectome için bildirilen 151 düğümle otomatik olarak bire bir eşitlik anlamına gelmez.

Test: `brain/original/cat-connectome-catlas-crosswalk.test.js`.


## Etap 63 — connectome ek dosya kaydı

Johnson ve arkadaşlarının makalesinin PMC sayfasındaki Supplementary Material bölümünden ek bir PDF bağlantısı doğrulandı: [Table_1.pdf](https://pmc.ncbi.nlm.nih.gov/articles/instance/7026623/bin/Table_1.pdf) (sayfada bildirilen boyut: 178.5 KB). Makale, Supplementary Table S1'in bölge kimliği/etiketi, lobar parcellation, betweenness centrality, degree, clustering coefficient ve strength alanlarını içerdiğini açıklıyor.

**Sınır:** PDF bağlantısı kayda alındı; bu çalışma turunda dosyanın kendisi indirilemedi ve içeriği incelenemedi. Bu nedenle henüz hiçbir satır projeye aktarılmadı. S1 düğüm ölçümleri, 151×151 çiftli bağlantı ağırlıkları matrisi değildir. Gerçek matrisin sayısal dosyası da hâlâ projeye aktarılmış değildir. Kaynak denetimi bu iki iddiayı ayrı tutar.


## Etap 64 — Europe PMC ek dosya erişim yolu

PMC'nin doğrudan PDF bağlantısı bu çalışma oturumunda CAPTCHA kontrolüne takıldı. Alternatif olarak Europe PMC'nin resmî SOAP servis belgesinde `getSupplementaryFiles` yöntemi doğrulandı: PMCID kabul ediyor ve ek dosyaları ZIP eki olarak döndürüyor. Bu yöntem, Johnson et al. (2020) için `PMC7026623` kimliğiyle denenecek.

- Resmî servis belgesi: [Europe PMC SOAP Web Service Reference Guide](https://dev.europepmc.org/docs/EBI_Europe_PMC_Web_Service_Reference.pdf), özellikle “getSupplementaryFiles” bölümü.
- Bu oturumda SOAP isteği henüz başarıyla çalıştırılmadı; arşiv indirilmedi ve PDF incelenmedi.
- Kaynak kaydında yöntem `officially_documented`, canlı erişim durumu `false` olarak tutulur.
- PDF/S1 verisi içeriği doğrulanmadan projeye aktarılmaz. S1 düğüm ölçümleri ile 151×151 kenar matrisi birbirine karıştırılmaz.

Kaynak erişim denemesi ve veri içe aktarma durumu ayrı tutulur; API'nin belgelenmiş olması, dosyanın başarıyla indirildiği anlamına gelmez.


## Etap 65 — gerçek ek dosya alımı için otomatik deneme

Europe PMC'nin resmî REST uç noktası `/{PMCID}/supplementaryFiles` ile ek dosyaları ZIP olarak sunuyor. [Servis belgesi](https://dev.europepmc.org/docs/EBI_Europe_PMC_Web_Service_Reference.pdf) ayrıca SOAP yöntemini açıklıyor; bu etapta REST indirme yolunu kontrollü biçimde deniyoruz.

- İndirme aracı: `tools/fetch_europepmc_supplement.py`
- Hedef kayıt: `PMC7026623`
- Yanıt boyutu üst sınırı: 20 MiB; seçilecek PDF için 5 MiB.
- ZIP bütünlüğü, beklenen `Table_1.pdf` adı ve PDF imzası kontrol edilir.
- Başarılı indirme ve PDF metin çıkarımı, GitHub Actions artifact'inde 7 gün tutulur; kaynak dosya repoya otomatik eklenmez.
- Erişim hatasında tanılama JSON'u artifact olarak korunur.
- PDF'den metin çıkarılması bilimsel doğrulama sayılmaz; S1 satırları ayrıca kaynakla karşılaştırılmadan projeye aktarılmaz.
- Bu otomasyonun canlı sonucu henüz doğrulanmadı.

Test: `tests/test_europepmc_supplement_fetcher.py`.


## Etap 66 — Johnson S1 tablosu içe aktarıldı

Europe PMC REST uç noktası `PMC7026623/supplementaryFiles` başarıyla yanıt verdi (HTTP 200). ZIP arşivinden `Table_1.pdf` çıkarıldı; PDF 6 sayfa ve tablo PDF'nin 2–5. sayfalarında yer alıyor. Görsel ve metin incelemesiyle 1–151 arası 151 benzersiz bölge satırı doğrulandı.

- Veri: `datasets/johnson-2020-supplementary-table-s1.csv`
- Kaynak/provenans: `datasets/johnson-2020-supplementary-table-s1.metadata.json`
- Kaynak PDF SHA-256: `1bd9275e7d628142c9a748447fbdc642ddff4f1bbfa5799149cb42e69eeb4040`
- Kaynak ZIP SHA-256: `84cf0ca81636e5103ccdccad971926b1c4c963bfbf9f7d0e048e254221428096`
- Tablo başlıkları, PDF'de göründüğü şekilde tutuldu. Açıklama paragrafında “strength” geçerken görünür tablo başlığında “participation coefficient” var; ayrı bir strength sütunu görünmüyor.
- `CNB` ve `PFdlR` satırlarında görünür “Clustering Coefficient” sütun değeri 1.14. Kaynak değeri değiştirilmedi; anomali olarak işaretlendi.
- Bu tablo düğüm başına ölçümler içerir; 151×151 çiftli bağlantı matrisi değildir. Simülatör sinaptik ağırlıkları olarak kullanılmaz.
- Kaynak Frontiers makalesi CC-BY 4.0 ilkelerine göre atıfla yeniden kullanım sunar; üçüncü taraf materyal istisnaları korunmalıdır.

Testler: `tests/test_johnson_s1_dataset.py` ve `brain/original/cat-connectome-source-evidence.test.js`.


## Etap 67 — Johnson S1 ↔ CATLAS kesin etiket eşlemesi

Johnson S1 tablosundaki 151 satırın tamamı CATLAS etiket tablosuyla tam metin eşleşmesi üzerinden eşlendi. Kural, S1 bölge etiketi ile CATLAS `label + hemisphere` değerinin birebir aynı olmasıdır; yaklaşık/fuzzy eşleşme yapılmaz.

- Eşleme: `datasets/johnson-2020-s1-catlas-crosswalk.csv`
- Kapsam ve fark raporu: `datasets/johnson-2020-s1-catlas-crosswalk.metadata.json`
- Üretici/denetleyici: `tools/audit_catlas_s1_crosswalk.py`
- Testler: `tests/test_catlas_s1_crosswalk.py`
- Sonuç: 151/151 S1 satırı eşleşti; 155 CATLAS etiketinden 4'ü S1'de bulunmuyor: ALd-L, ALd-R, ALv-L, ALv-R.
- S1'nin lobar parcellation alanı ile CATLAS'ın atlas grubu ayrı sınıflandırmalar olarak tutulur; aynı şeymiş gibi birleştirilmez.
- Bu yalnızca tanımlayıcı etiket eşlemesidir; anatomik sınırların, lif yollarının veya sinaptik bağlantıların doğrulandığı anlamına gelmez.


## Etap 68 — CATLAS seçili bölge S1 ölçümleri

3D CATLAS görüntüleyicisine Johnson et al. (2020) S1 düğüm ölçümleri bağlandı. Kullanıcı bir CATLAS bölgesini listeden veya 3D yüzeyden seçtiğinde, voxel değeri üzerinden kesin S1 crosswalk kaydı bulunur ve dört kaynak ölçümü ayrı panelde gösterilir: betweenness centrality, degree, participation coefficient ve clustering coefficient.

- Lookup modülü: `site/cat-atlas-region-metrics.js`
- Testler: `site/cat-atlas-region-metrics.test.js`
- Görüntüleyici: `site/cat-atlas-viewer.js`
- Arayüz: `site/index.html`
- Üretim varsayılanında 151 satırın tamamı zorunludur; eksik, yinelenen veya etiket uyuşmazlığı bulunan eşlemeler reddedilir.
- Ölçümler başarısız yüklenirse 3D atlas çalışmaya devam eder ve panel açıklayıcı hata mesajı gösterir.
- Bu düğüm ölçümleri sinaptik ağırlık, bağlantı matrisi, davranış veya duygu ölçümü değildir.
- Tarayıcıda gerçek CATLAS dosyasıyla WebGL uçtan uca testi bu CI adımında yapılmaz; CI lookup mantığını ve JavaScript sözdizimini doğrular.


## Etap 69 — GitHub Pages giriş sayfasına CATLAS entegrasyonu

Önceki Etap 68 arayüzü `site/index.html` içinde bulunuyordu; GitHub Pages ise depo kökündeki `index.html` dosyasını yayınladığı için gerçek canlı giriş sayfasında atlas bölümü henüz görünmüyordu. Bu aşamada CATLAS bölümü, S1 ölçüm paneli ve görüntüleyici modül yüklemesi kök `index.html` dosyasına da eklendi. NIfTI okuyucu import map'e eklendi.

- S1 CSV URL'leri artık görüntüleyici modülünün konumuna göre `new URL(..., import.meta.url)` ile çözülür; sayfanın kökte veya `site/` altında açılmasına bağlı değildir.
- Ölçüm biçimleyicisi gerçek satır sonları üretir.
- Canlı 3D WebGL etkileşimi bu aşamada gerçek tarayıcıda henüz uçtan uca doğrulanmadı; CI testleri bu sınırlamayı ortadan kaldırmaz.


## Etap 610 — CATLAS yüzey örnekleme kapsamı denetimi

3D yüzey, performans için NIfTI etiket hacmini örnekleyerek oluşturulur. Bu nedenle tam hacimde bulunan her küçük etiketin örneklenmiş yüzeyde temsil edilmesi garanti değildir. Önceki arayüzde bu ayrım görünür değildi.

- `site/cat-atlas-coverage.js`, tam voxel hacmindeki etiketleri yüzey üçgenlerinde bulunan etiketlerle karşılaştırır.
- Görüntüleyici artık toplam hacim etiket sayısını, yüzeyde temsil edilen etiket sayısını ve örnekleme nedeniyle yüzeyde görünmeyen etiketleri raporlar.
- Bölge listesindeki bir etiketin yüzeyde görünmemesi, etiketin anatomik hacimde bulunmadığı anlamına gelmez; yalnızca mevcut yüzey örneklemesinin onu temsil etmediğini gösterir.
- Denetim sayısal etiket kapsamını ölçer; anatomik doğruluk, bölge sınırlarının kalitesi veya klinik uygunluk hakkında hüküm vermez.
- Testler sentetik etiket haritaları kullanır; gerçek CATLAS dosyasındaki kapsam sonucu tarayıcıda ayrıca gözlemlenmelidir.

Test: `site/cat-atlas-coverage.test.js`.
