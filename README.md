# DIGI-CAT

DIGI-CAT, kedi davranışlarını basit bir simülasyon ortamında incelemek için geliştirilen açık kaynaklı bir araştırma prototipidir.

> **Bilimsel sınır:** Bu proje gerçek bir kedinin beynini kopyalamaz; bilinç veya öznel deneyim simüle ettiğini iddia etmez. v0.2'deki LIF ağı, açıklanabilir ve basitleştirilmiş bir hesaplamalı sinir ağı prototipidir.

## Özellikler
- 2B ortamda kedi durumları: açlık, enerji, merak ve stres
- Algı, karar, eylem ve hafıza katmanları
- Kural tabanlı utility karar sistemi
- Deneysel LIF (Leaky Integrate-and-Fire) karar ağı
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
python main.py --brain lif
python main.py --headless --brain lif --steps 6000 --seed 1
```

## Testler
```bash
python -m unittest discover -s tests -v
python -m unittest test_digicat -v
```

## v0.2 LIF prototipi
LIF nöronları sızıntılı membran potansiyelini ve eşik aşımında spike üretimini basitçe temsil eder. Dört çıktı popülasyonu (EAT, PLAY, REST, EXPLORE) sabit, elle belirlenmiş ağırlıklarla beslenir. Bu sürümde öğrenme/plastisite yoktur; ağ biyolojik ölçekte kalibre edilmemiştir.

Ayrıntılar: [DIGICAT_v0.2_PLAN.md](DIGICAT_v0.2_PLAN.md).

## Proje ilkesi
Sonuçlar ölçülebilir, tekrarlanabilir ve sınırları açıkça belirtilmiş deneyler olarak sunulur. Davranış taklidi, basitleştirilmiş sinirsel modelleme ve gerçek beyin emülasyonu birbirinden ayrı kavramlardır.

## Tarayıcı laboratuvarı: 3D

Tarayıcı laboratuvarı Three.js tabanlı 3D bir ev ortamıdır. Üç kamera modu bulunur: serbest kamera, kedinin gözünden ve sahibinin gözünden. Kedi; WASD/ok tuşları, zemin tıklaması ve mama, oyun, dinlenme, sevme komutlarıyla yönlendirilebilir. Açlık, enerji, merak ve stres değişkenleri ile dört LIF karar grubunun etkinliği birlikte gösterilir.

- `site/assets/cat.glb`: `cat.blend` dosyasından Blender 5.0.1 ile dışa aktarılan gerçek kedi modeli.
- `site/assets/model-a.glb` ve `model-b.glb`: Depoya yüklenen iki ek GLB model adayı; arayüzde sahibin modeli olarak seçilebilir.
- `site/assets/cat-model-report.json`: Blender tarafından oluşturulan model inceleme raporu.

**Animasyon sınırı:** İncelenen `cat.blend` dosyasında tek bir mesh vardır; armature, vertex group veya hazır animasyon klibi yoktur. Web sürümü modeli 3D ortamda gösterir ve basit prosedürel gövde hareketi uygular. Doğal yürüme, koşma, kuyruk ve baş hareketleri için modelin ayrıca riglenmesi ve animasyon kliplerinin hazırlanması gerekir. Ek GLB adayları da şu an mesh-only dosyalardır.

### GitHub Pages ile yayımlama

1. Depoda **Settings → Pages** bölümünü aç.
2. **Build and deployment → Source** alanında **GitHub Actions** seç.
3. `.github/workflows/deploy-pages.yml` iş akışı, `site/` klasörünü otomatik yayımlar.
4. Yayın adresi: https://alimiranerr-arch.github.io/DIGI-CAT-Hako/

## Araştırma ve katkı açıklaması

Proje, 12 yaşındaki bir öğrenci tarafından başlatılmış ve bireysel olarak yürütülmektedir. Araştırma fikri, proje kararları ve deneyin yönlendirilmesi öğrenciye aittir. Yazılım geliştirme ve kod inceleme süreçlerinde yapay zekâ araçlarından destek alınmıştır. Harici model ve varlıkların kaynak/lisans bilgileri kullanıldıkları sürümde ayrıca belirtilmelidir.

## Özel teşekkürler

- **Grab3D:** DIGI-CAT için 3D model kaynağı.
- **ImgTo3D:** Görselleri ücretsiz kullanım imkânıyla Blender'da kullanılabilen 3D modellere dönüştürmemize yardımcı olduğu için.

Not: ImgTo3D'nin çıktısı GLB gibi Blender'da açılabilen 3D model formatıdır; .blend dosyası değildir. Model Blender'da açılıp düzenlendikten sonra ayrıca .blend olarak kaydedilebilir.


## Etap 1 — yaşam ve fizik prototipi

Tarayıcı laboratuvarına `site/etap1-systems.js` ile hızlandırılmış yaşam takvimi, yavru kediden yetişkine görsel ölçek gelişimi ve etkileşimli ev eşyaları için ilk fizik prototipi eklendi. Bardak, tabak, mama kutusu ve oyuncak top; yerçekimi, yüzey teması, sekme ve basitleştirilmiş çarpışmalarla hareket eder. Nesneye tıklayarak hareket başlatılabilir.

Bu fizik sistemi henüz üretim kalitesinde genel amaçlı fizik motoru değildir. Gerçekçi çarpışma doğruluğu, karmaşık eklemler, kırılma ve sıvı fiziği sonraki geliştirme işidir. Kedi büyümesi hızlandırılmış bir görsel yaklaşımdır; biyolojik gelişimin birebir kopyası değildir. İnsan cinsiyet tercihi arayüzü eklenmiştir, ancak mevcut iki GLB adayının cinsiyet/rig özellikleri doğrulanmamıştır.

Ayrıntılı durum: [ETAP1_PROGRESS.md](ETAP1_PROGRESS.md). Etap 2, kullanıcı açıkça izin verene kadar beklemede kalır.
