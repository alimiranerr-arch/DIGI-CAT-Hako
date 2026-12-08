# Biyolojik Ölçek Denetimi — FELIS NeuroModel / DIGI-CAT

**Denetim tarihi:** 2026-12-08  
**Denetlenen dal:** `main`  
**Amaç:** Mevcut yazılımın gerçekten neyi simüle ettiğini, neyi yalnızca temsil ettiğini ve biyolojik ölçeğe yaklaşmak için hangi mimari adımların gerektiğini açıkça ayırmak.

## 1. Kısa sonuç

Mevcut proje, tam bir kedi beyni simülasyonu değildir. İçinde küçük bir biyofiziksel nöron prototipi, bölgesel sinyal ağları, anatomik referanslar ve büyük ölçekli hücre sayılarını temsil eden kaba toplulaştırılmış bir katman bulunur. Bu katmanların hiçbiri tek başına 1,2 milyar kedinin nöronunu tek tek simüle etmez.

## 2. Kaynak kodda doğrulanan sayılar

| Katman | Kaynakta görülen durum | Doğru yorum |
|---|---:|---|
| Açıkça oluşturulan biyofiziksel nöronlar | 96 | Dört yapay işlev grubunda 24'er hücre. Tek tek durum değişkenleriyle güncellenir. |
| Açıkça oluşturulan sinaps nesneleri | 528 | 96 hücrenin her biri için 5 temel bağlantı (480) ve 12 yolun her biri için 4 ek bağlantı (48). |
| Adlandırılmış işlevsel yol | 12 | Dört yazılım grubunu bağlayan soyut yollar; doğrulanmış kedi akson haritası değildir. |
| Bölgesel sinyal ağı | 18 kenar | 13 düğümlü, ağırlıklı ve seyrek bir yazılım grafiği. |
| Anatomik toplulaştırma birimleri | 1.217 | Birim başına en çok 1.000.000 biyolojik nöronu temsil eden kaba sayım kutuları; ayrı ayrı biyolojik hücre veya sinaps değildir. |
| Sayı atlasındaki yuvarlanmış sanal birim toplamı | 1.215 | Bölge nöron sayılarının en yakın milyona yuvarlanmasıyla elde edilen gösterim; 1.217 adet `ceil` tabanlı toplulaştırma kutusuyla aynı hesap değildir. |
| Kortikal atlas | 71 alan | Kaynak makaledeki serebral korteks alan sayısı; bütün beyin bölgesi sayısı değildir. |
| CATLAS etiket atlası | 155 etiket | Anatomik etiketler; tek başına bağlantı veya nöron simülasyonu anlamına gelmez. |

### 96 açık nöronun dağılımı

`brain/original/cat-biophysical-neurons.js` içinde `GROUPS=["eat","play","rest","explore"]` ve `N_PER_GROUP=24` tanımlıdır. Dolayısıyla:

- eat: 24
- play: 24
- rest: 24
- explore: 24
- **Toplam: 96 açıkça simüle edilen hücre**

Bu hücreler basitleştirilmiş çok bölmeli, Hodgkin–Huxley esinli dinamikler ve sinaptik aktarım vekilleri kullanır. Parametreler kediye özgü deneysel kalibrasyon olarak sunulmamalıdır.

### 528 sinapsın hesabı

- Genel bağlantı döngüsü: 96 × 5 = 480 bağlantı nesnesi.
- 12 işlevsel yolun her biri: 4 ek bağlantı = 48.
- Toplam: 480 + 48 = **528**.

Bunlar simülatördeki bağlantı nesneleridir; kedinin gerçek sinaps sayısı veya gerçek bağlantı topolojisi değildir.

### 1,2 milyar ölçeğinin anlamı

`cat-neuron-atlas.js`, bir çalışmadaki tek bir evcil kedi örneğine dayanan yaklaşık 1.215.210.000 toplam beyin nöronu tahminini (çalışmanın kapsamı olfaktör bulbu hariç) kaynak notuyla tutar. Bölgesel sayılar milyon nöronluk toplulaştırma kutularına çevrilir.

`cognitive-brain.js` bu kutuların her birine bölgesi için ortak bir sinyal uygular ve basit aktivasyon/eşik sayaçlarını günceller. Bu, bir milyondan fazla hücrenin ayrı membran voltajlarını, dendritlerini, aksonlarını, sinapslarını veya spike zamanlarını hesaplamak değildir. Bu nedenle proje **1,2 milyar nöronu simüle ediyor** diye tanıtılamaz; yalnızca bazı anatomik sayıları toplulaştırılmış temsilde gösterir.

Ayrıca `getVirtualNeuronCount()` en yakın tam sayıya yuvarlarken `anatomicalPopulations` uzunluğu `ceil` ile hesaplanır. Bu yüzden gösterilen sanal birim sayıları ile oluşturulan toplulaştırma kutularının sayıları farklı olabilir. İleride bu iki gösterim tek, açıkça tanımlanmış sayım politikasına bağlanmalıdır.

## 3. Anatomik ve bağlantısal kapsamın sınırları

- `cat-region-atlas.js` işlevsel anatomi referansıdır; her alt bölge için kediye özgü hücre sayısı vermez.
- `cat-neuron-atlas.js` bazı büyük bölümler için sayısal tahmin verir; talamusu, hipotalamusu, bazal gangliyonları ve beyin sapının alt bölümlerini ayrı ayrı sayısallaştırmaz. Bu değerleri kanıtsız bölmek doğru değildir.
- `cat-synapse-network.js` içindeki 18 kenar, açıklayıcı bir bölgesel sinyal grafiğidir; anatomik bağlantıların tam listesi veya ölçülmüş sinaptik yoğunluklar değildir.
- 12 yol da dört yazılım grubunu bağlayan kavramsal yollar olarak ele alınmalıdır.
- 71 alanlık kortikal atlas ile 155 CATLAS etiketi farklı kaynak/etiket kapsamlarıdır; birbiriyle aynı sayım değildir.
- Beyaz cevher/DTI verisi makroskopik yolaklar hakkında bilgi verebilir; tek tek aksonları ve sinapsları kendiliğinden ortaya çıkarmaz.

## 4. Biyolojik ölçeğe yaklaşmak için önerilen mimari

Tam beyni tek tek hücrelerle modellemeyi varsayılan hedef yapmak yerine çok çözünürlüklü bir mimari kurulmalıdır:

1. **Anatomi katmanı:** Kediye özgü atlas alanları, koordinatlar, sınırlar ve kaynak sürümleri. Her veri parçası kaynak ve güven düzeyiyle tutulmalı.
2. **Hücre-popülasyonu katmanı:** Bölge × hücre sınıfı bazında bilinen sayımlar. Bilinmeyen hücre sayıları boş/unknown kalmalı; başka türlerden alınan değerler kedi ölçümü gibi gösterilmemeli.
3. **Topluluk dinamiği katmanı:** Büyük popülasyonlar için oran/yoğunluk veya yoğunluk tabanlı diferansiyel modeller. Bu katman milyonlarca hücreyi toplu temsil eder; tek hücre simülasyonu olduğu iddia edilmez.
4. **Mikrodevre katmanı:** Kaynak verisi daha güçlü olan seçilmiş devrelerde tek tek nöron ve sinaps simülasyonu. Mevcut 96 hücrelik model burada küçük bir prototip olarak kalabilir.
5. **Bağlantı katmanı:** Bölge ve hücre sınıfı projeksiyonları; her kenarda kaynak, yön, belirsizlik ve kanıt türü. Veri yoksa bağlantı uydurulmaz.
6. **Çözünürlük eşleme katmanı:** Mikrodevre etkinliğini popülasyon ve bölge katmanına aktarırken hangi büyüklüğün nasıl toplulaştırıldığı açıkça tanımlanmalı.
7. **Doğrulama katmanı:** Yazılım testlerinden ayrı olarak, yayınlanmış kedi fizyolojisi verilerine karşı ölçülebilir karşılaştırmalar yapılmalı. Parametre uyumu, bağımsız doğrulama ve duyarlılık analizi birbirinden ayrılmalı.

## 5. Öncelikli teknik borç

1. Sanal nöron sayısı ile toplulaştırma kutusu sayımını tek bir açık politikada birleştirmek.
2. Her anatomik bölge için `measured`, `derived`, `inferred`, `unknown` gibi kanıt durumlarını standartlaştırmak.
3. 96 hücrelik mikrodevreyi anatomik olarak belirli bir kedi devresiymiş gibi adlandırmamak.
4. 528 bağlantının yapay oluşturulduğunu arayüz ve raporlarda görünür kılmak.
5. Bölgesel sinyal grafiği, anatomik atlas ve biyofiziksel mikrodevre arasındaki bağlantıların hangi veriye dayandığını belgelemek.
6. Yeni nöron/popülasyon sayıları eklemeden önce kaynak, hücre sınıfı, beyin bölgesi, örneklem ve belirsizlik bilgisini zorunlu tutmak.

## 6. Bilimsel iletişimde kullanılacak doğru ifade

> FELIS NeuroModel, kedi nöroanatomisi ve yayımlanmış hücre sayısı tahminlerinden yararlanan; bölgesel toplulaştırma, soyut bağlantı ağları ve küçük ölçekli biyofiziksel nöron prototiplerini bir araya getiren çok katmanlı bir hesaplamalı model geliştirme çalışmasıdır. Tam kedi beynini veya tüm nöronlarını tek tek simüle ettiği iddia edilmez.

## 7. Denetlenen ana dosyalar

- `brain/original/cat-biophysical-neurons.js`
- `brain/original/cognitive-brain.js`
- `brain/original/cat-neuron-atlas.js`
- `brain/original/cat-region-atlas.js`
- `brain/original/cat-synapse-network.js`
- `brain/original/cat-anatomy-reference.js`
- `brain/original/cat-neuron-parameter-register.js`
- `brain/original/cat-neuron-evidence-mapping.js`

Bu belge kaynak kodun mevcut davranışını açıklar; henüz simülatör mimarisini değiştirmez.
