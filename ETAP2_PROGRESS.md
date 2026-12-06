# DIGI-CAT — Etap 2 ilerleme kaydı

## Durum
Etap 2 başlatıldı. Aşağıdaki kodlar araştırma prototipidir; gerçek kedi beyninin birebir emülasyonu değildir.

## Eklenen hesaplamalı beyin bileşenleri

### Çok bölgeli işlevsel ağ
- Görsel korteks
- İşitsel korteks
- Somatik duyu sistemi
- Koku sistemi
- Hipokampus / bellek
- Amigdala / önem ve tehdit değerlendirmesi
- Hipotalamus / homeostatik ihtiyaçlar
- Ön-alan / bağlam entegrasyonu
- Bazal gangliyon / eylem seçimi
- Motor korteks
- Beyin sapı
- Uyku ve bellek pekiştirme sistemi

Bağlantı ağı, yayınlanmış nörobilim bilgisinden esinlenen açıklanabilir bir işlevsel grafiktir. Bağlantı katsayıları ölçülmüş kedi connectome verisi değildir.

### Nöral dinamikler
- Eylem nüfuslarında sızıntılı integrate-and-fire (LIF) hücreleri.
- 10 ms alt adım entegrasyonu.
- Nüfus spike sayımı ve etkinlik takibi.
- Bazal gangliyon benzeri rekabetçi eylem seçimi.

### Öğrenme ve hafıza
- Açlık, susuzluk, enerji, merak, stres, uyaran yakınlığı ve uyku baskısı özellikleri.
- Kısa süreli deneyim izleri.
- Bağlamı kaba aralıklara bölen ilişkisel uzun süreli hafıza.
- Deneyim sonucundan gelen ödül ile modüle edilen sinaptik ağırlık güncellemesi.
- Uyku sırasında kısa süreli izlerin tekrar oynatılması ve pekiştirilmesi.
- Tarayıcı sürümünde ağırlık ve uzun süreli izler localStorage ile saklanır.
- Python sürümünde MemoryStore deneyim kayıtlarını, CognitiveBrain ise öğrenilmiş ağırlık ve uzun süreli izleri sürümlü `digicat_brain_state.json` dosyasında saklar.

## Entegrasyon
- Tarayıcıdaki 3D simülasyonun karar döngüsü yeni bilişsel modelden eylem seçer.
- Mevcut dört eylem (yemek, oyun, dinlenme, keşif) korunur.
- Beyin paneli 12 işlevsel bölgenin etkinliğini, karar nüfuslarını, hafıza izlerini ve uyku tekrarlarını gösterir.
- Sevme etkileşimi somatik-duyusal uyaran, mama/oyun/dinlenme sonuçları ödül sinyali üretir.
- Python simülasyonunda `--brain cognitive` seçeneği eklendi ve varsayılan beyin oldu. Bölüm sonuçları `learn()` arayüzü üzerinden plastisiteye aktarılır.

## Bilimsel sınırlamalar
- Bu ağ gerçek kedinin nöron sayısını, anatomik hücre tiplerini, sinaps yoğunluğunu, bağlantı yönlerini veya biyofizik parametrelerini birebir temsil etmez.
- İşlevsel bölge isimleri biyolojik referanslardır; prototip bağlantı ağı hipotez/oyunlaştırılmış başlangıç parametreleri içerir.
- Model bilinç, öznel duygu veya gerçek kedi düşüncesi iddiasında bulunmaz.
- Gerçek connectome'a yaklaşmak için atlas verilerinin lisans/format kontrolü, sayısallaştırılması, alan eşlemesi, bağlantı matrisi doğrulaması ve parametre kalibrasyonu gerekir.

## Sonraki geliştirme
1. Yayınlanmış kedi atlasları ile bölge adlarını ve topolojiyi karşılaştırmak.
2. Görsel/işitsel duyusal girişleri 3D sahnedeki gerçek olaylara bağlamak.
3. Daha iyi epizodik ve mekânsal bellek.
4. Uyku evreleri ve tekrar oynatma protokolü.
5. Deney tasarımı, ölçülebilir başarı metrikleri ve karşılaştırmalı testler.
6. Python beyin durumunun uzun süreli deneylerle kalibrasyonu ve sürüm geçiş testleri.
