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
- Literatürde incelenen bir evcil kedi için yaklaşık 1,2 milyar toplam nöron ve 250 milyon serebral korteks nöronu raporlanmıştır.
- Beyincik değeri, raporlanan yaklaşık 3,8:1 beyincik/korteks oranından türetilmiş yaklaşık 950 milyon olarak gösterilir.
- Bir sanal birim 1 milyon biyolojik nöronu temsil eder. Bunlar tek tek simüle edilen hücreler değildir; sıkıştırılmış popülasyon ölçeğidir.
- Koku soğancığı, hipokampus, amigdala, hipotalamus, talamus, bazal gangliyonlar ve beyin sapı için aynı kaynaklarda güvenilir ayrı hücre sayıları verilmediğinden `null` tutulur. Bilinmeyen sayılar sıfır veya uydurma tahmin olarak gösterilmez.
- Kaynak: Jardim-Messeder et al. (2017), DOI 10.3389/fnana.2017.00118; ayrıca 2023 connectome derlemesinin evcil kedi bölümü.
