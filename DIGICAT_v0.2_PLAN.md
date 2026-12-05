# DIGI-CAT v0.2 — LIF başlangıç ağı

## Bu sürümde
- Eski kural tabanlı `UtilityBrain` korunur.
- `digicat/neural_brain.py` içine dört çıktı nüfuslu LIF karar ağı eklenir.
- Girdiler: açlık, enerji, merak, stres ve görülen mama/oyuncak/dinlenme nesneleri.
- Her karar 10 ms'lik adımlarla 500 ms boyunca simüle edilir.
- `LIFBrain.last_activity` her davranış nüfusunun spike sayısını verir.

## Bilimsel sınırlar
Bu, basitleştirilmiş ve boyutsuz bir LIF oyuncak modelidir; biyolojik kedi beyni,
bilinç veya gerçek nöron bağlantı haritası değildir. Ağırlıklar elle belirlenmiştir.
Bu sürüm öğrenme yapmaz. Hafıza mevcut sürümde deneyimleri kaydeder ancak kararları
henüz etkilemez.

## Sonraki deneyler
1. Aynı başlangıç koşullarında UtilityBrain ve LIFBrain davranışlarını karşılaştır.
2. Farklı açlık/enerji/stres değerlerinde çıktı spike sayılarını ölç.
3. Parametreleri sabitleyip rastgele tohumlarla tekrarlanabilirlik testleri yap.
4. Sonraki sürümde ancak ölçülebilir bir öğrenme kuralı (ör. sınırlı STDP) ekle.
