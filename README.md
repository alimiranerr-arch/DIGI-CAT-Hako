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

## Tarayıcı laboratuvarı

Etkileşimli web sürümü `site/` klasöründedir. Ev haritasında tıklayarak veya WASD/ok tuşlarıyla kediyi yönlendirebilir; mama, oyun, dinlenme ve sevme komutları verebilirsin. Açlık, enerji, merak ve stres değişkenleri ile dört LIF karar grubunun etkinliği canlı gösterilir.

Web sürümündeki kedi, şu an animasyonlu 2B çizimdir. 3B `.blend` modelinin tarayıcıya aktarılması sonraki geliştirme adımıdır. Tarayıcı sürümü, Python prototipinin açıklanabilir karar yaklaşımını örnekleyen ayrı bir görselleştirme katmanıdır.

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
