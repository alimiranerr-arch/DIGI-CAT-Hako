# DIGI-CAT — Etap 1 ilerleme kaydı

## Bu committe başlatılan sistemler

### Yaşam takvimi ve büyüme
- Başlangıç yaşı 8 hafta olarak tanımlandı.
- Simülasyon saati hızlandırılmıştır: 24 gerçek dakika = 1 simülasyon günü.
- Yavru, genç, ergen ve yetişkin aşamaları için ölçek eğrisi eklendi.
- Yaş ilerlemesini durdurma kontrolü eklendi.
- Bu eğri, gerçek kedinin biyolojik gelişiminin bilimsel olarak doğrulanmış birebir modeli değildir; araştırma prototipindeki görsel büyüme yaklaşımıdır.

### Ev eşyası fiziği
- Cam bardak, seramik tabak, metal mama kutusu ve oyuncak top sahneye eklendi.
- Yerçekimi, zemin teması, masa üstü desteği, sekme, sürtünme, oda sınırları ve basit nesne-nesne çarpışmaları eklendi.
- Nesneye tıklamak fizik simülasyonunu uyandırır; kedi hafif nesnelere çarparak onları hareket ettirebilir.
- Bu ilk sürüm özel amaçlı basit bir rigid-body prototipidir. Üretim kalitesinde çarpışma, kırılma, sıvı ve karmaşık eklem fiziği için sonraki geliştirmede Rapier/PhysX benzeri tam fizik motoru değerlendirilmelidir.

### Karakter seçimi
- Erkek/kadın görünüm tercihi ve iki mevcut insan GLB adayını seçmek için kontroller eklendi.
- Mevcut GLB dosyalarının cinsiyet sunumu ve animasyon rig'i doğrulanmadığından seçim henüz ayrı erkek/kadın karakter modeli garantisi vermez. Ayrı, lisansı doğrulanmış ve rig'li insan modelleri gerektiğinde eklenecektir.

## Henüz tamamlanmamış Etap 1 işleri
- Kedi modelinin gerçek rig ve doğal animasyon klipleri.
- Erkek ve kadın insan karakterleri için ayrı, doğrulanmış modeller.
- İnsan NPC günlük rutinleri ve etkileşim animasyonları.
- Kedi büyüme aşamalarında morfolojik model/mesh değişimi (şu anda ölçek eğrisi kullanılır).
- Daha kapsamlı fizik motoru, eşya tutma/taşıma ve kırılabilir nesne davranışları.
- Günlük rutin, beslenme, su, kum kabı, uyku ve kalıcı kayıt sistemi.
- Tarayıcı testleri, performans ve erişilebilirlik kontrolleri.

## Etap sınırı
Etap 2 (gelişmiş beyin simülasyonu) kullanıcı açıkça "2. etaba geç" demeden başlatılmayacaktır.
