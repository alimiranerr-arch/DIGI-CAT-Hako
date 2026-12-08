# Çok Çözünürlüklü Kedi Sinir Sistemi Mimarisi — Tasarım Taslağı

**Durum:** Tasarım önerisi; henüz biyolojik doğrulama veya tam uygulama değildir.  
**İlke:** Her katman, yalnızca dayandığı kanıtın izin verdiği ayrıntı düzeyinde modellenir.

## Hedef

Kedi sinir sistemini tek bir devasa tek-hücre simülasyonu olarak varsaymak yerine, farklı veri ve hesaplama ölçeklerini bir araya getiren, birbirine açıkça eşlenmiş bir model kurmak.

## Katmanlar

### A. Kaynak ve anatomi katmanı
- CATLAS gibi kediye özgü atlasların bölge/koordinat/etiket bilgisi.
- Her kayıtta kaynak DOI/URL, örneklem, tür, ölçüm yöntemi, çözünürlük ve lisans bilgisi.
- Ölçülmeyen alt bölge sayıları `null/unknown` kalır; toplam değer keyfî alt bölgelere dağıtılmaz.

### B. Hücre sayımı ve popülasyon envanteri
- Bölge ve mümkün olduğunda hücre sınıfı başına sayı.
- Kanıt durumları: `measured_estimate`, `derived_estimate`, `inferred`, `unknown`.
- Bir milyon nöronluk sanal birim yalnızca muhasebe/toplulaştırma birimidir; bireysel hücre değildir.
- Birimleri hesaplarken `ceil(count / scale)` kullanılır; son birim kalan hücreleri temsil eder. Birimlerdeki `representedNeurons` toplamı kaynak sayıya tam eşit olmalıdır.

### C. Bölgesel popülasyon dinamiği
- Büyük nüfuslar için toplu etkinlik, ateşleme oranı veya uygun olduğunda diferansiyel denklem temsilleri.
- Her değişkenin birimi ve biyolojik karşılığı belgelenir.
- Toplu model sonuçları tek nöron spike dizisi gibi sunulmaz.

### D. Hücre sınıfı ve mikrodevre modelleri
- Tek tek nöron simülasyonu yalnızca veri/hesaplama gerekçesi olan seçilmiş devrelerde.
- Mevcut 96 hücrelik ağ bu katmanda bir başlangıç yazılım prototipidir.
- Hücre parametreleri, kediye özgü deneysel veriyle desteklenmiyorsa açıkça `illustrative` olarak etiketlenir.
- Gerçek devre bağlantısı bilinmiyorsa yapay bağlantılar anatomik gerçek gibi adlandırılmaz.

### E. Bölgeler arası bağlantı katmanı
Her bağlantı kaydı en az şu alanları taşımalıdır:
- kaynak ve hedef bölge/hücre sınıfı,
- yön ve bağlantı türü,
- kanıt kaynağı ve veri sürümü,
- güven/kanıt seviyesi,
- ölçülmüş mü, çıkarılmış mı, yoksa yalnızca model varsayımı mı olduğu.

DTI/tractography makroskopik beyaz cevher yollarını destekleyebilir; tekil sinaps topolojisini doğrudan vermez.

### F. Ölçekler arası eşleme
- Mikrodevre -> popülasyon: spike sayısı/oranı, zaman penceresi ve normalizasyon açıkça tanımlanır.
- Popülasyon -> bölge: yalnızca aynı bölgeye ve tanımlı ölçü birimlerine ait sinyaller toplanır.
- Geri besleme, ayrı bir model varsayımı olarak kaydedilir.
- Eşleme katsayıları kaynaklı değilse kalibre edilmemiş parametre olarak işaretlenir.

### G. Doğrulama ve belirsizlik
- Yazılım testleri, sayısal doğrulama, parametre kalibrasyonu ve bağımsız biyolojik doğrulama ayrı raporlanır.
- Aynı veri hem kalibrasyon hem bağımsız test için kullanılmaz.
- Her sonuçta kullanılan kaynak veri sürümü, parametre seti, zaman adımı ve rastgelelik tohumu saklanır.
- Veri yetersizse model kapsamı daraltılır; eksik biyoloji uydurularak doldurulmaz.

## Uygulama sırası

1. **Sayım tutarlılığı:** sanal birim sayısı ile ayrılan toplulaştırma kutularının birebir eşleşmesi. (İlk teknik düzeltme.)
2. **Kanıt şeması:** her bölge/hücre/bağlantı kaydına standart kanıt metadata'sı.
3. **Popülasyon kayıtları:** yalnızca kaynakta desteklenen bölge × hücre sınıfı değerleri.
4. **Bölgesel dinamik prototipi:** en iyi veri bulunan az sayıda bölgeyle başlama.
5. **Mikrodevre entegrasyonu:** 96 hücrelik modeli sınırlı, açıkça tanımlı devre prototipi olarak bağlama.
6. **Ölçekler arası testler:** korunum, birim, zaman adımı, duyarlılık ve yeniden üretilebilirlik.
7. **Bağımsız biyolojik karşılaştırma:** kullanılabilir kedi verisi bulunduğunda, önceden tanımlanmış metriklerle.

## Şimdilik yapılmayacaklar

- Kedinin tüm nöronlarını tek tek simüle ettiğimizi iddia etmek.
- Kaynak olmadan bölgesel veya hücre tipi nöron sayıları üretmek.
- 96 hücrelik sentetik ağı gerçek connectome gibi sunmak.
- Model aktivitesini doğrudan duygu, niyet veya bilinç ölçümü olarak yorumlamak.
- Sırf sayı büyüsün diye milyonlarca yapay nöron nesnesi oluşturmak.

## Başarı ölçütü

Mimarinin başarısı en büyük nöron sayısı değil; kaynakla izlenebilir biyolojik kapsam, doğru ölçek eşlemesi, hesaplanabilirlik, belirsizliğin dürüst raporlanması ve bağımsız veriye karşı sınanabilir tahminler üretmesidir.

## Hücre sınıfı × bölge kanıt eşlemesi

`brain/original/cat-cell-region-evidence.js`, yayımlanmış kedi korteks elektrofizyolojisi referansında açıkça bildirilen ateşleme örüntülerini yalnızca raporlandıkları kortikal alanlara eşler. Bu eşleme hücre sayısı veya yaygınlık tahmini değildir. Ateşleme örüntüsü; hücre morfolojisi ve nörotransmitter kimliğiyle aynı şey değildir. Mevcut genel simülatör rolleri (pyramidal, interneuron, relay, motor) bölgeye özgü deneysel kalibrasyon bulunmadığı için biyolojik ateşleme sınıflarına atanmaz.


## Bölgeler arası bağlantı kanıt kaydı

`brain/original/cat-region-connectivity-evidence.js`, Johnson et al. (2020) kedi DTI beyaz cevher atlasında listelenen makroskopik yol ailelerini kayıt altına alır. Bu sürüm, yalnızca atlasın yol adını ve sınıfını doğrular. Yolun kesin başlangıç/bitiş bölgeleri, tekil akson/sinaps topolojisi ve yönlü bilgi akışı bu metadata'dan çıkarılamaz; uç noktalar ve yön bu yüzden bilinmiyor olarak kalır. Mevcut simülasyon bağlantıları ayrıca yazılım varsayımıdır ve bu kayıtlarla biyolojik connectome'a dönüştürülmez.


## Yazılım yolu × anatomik kanıt uyumluluğu

`brain/original/cat-model-pathway-compatibility-audit.js`, `CAT_NEURAL_PATHWAYS` içindeki davranışsal popülasyonlar arası 12 yazılım yolunu DTI atlası kayıtlarıyla karşılaştırır. `eat`, `play`, `rest` ve `explore` anatomik bölge adları değildir. DTI yol ailelerinin uç noktaları bu kayıtlarda çözülmediği için mevcut model yollarının hiçbiri anatomik bağlantı olarak doğrulanmaz. Denetim, her yolu açıkça model varsayımı olarak tutar; ileride karşılaştırma yapılabilmesi için kaynaklı anatomik uç noktalar ve popülasyon-bölge eşlemesi ister.


## Etap 59 — kaynaklı anatomik yol açıklamaları

`brain/original/cat-region-endpoint-evidence.js`, Johnson et al. (2020) makalesinde açıkça tarif edilen kedi beyaz cevher yollarını bölge düzeyinde kaydeder. Kaynak sekiz yetişkin kedinin in-vivo DTI verisini kullanır; makalede CATLAS üzerinden 151 bölge düğümlü makroskopik yapısal connectome oluşturulduğu açıklanır.

Kayıtlı tarif örnekleri:
- Forniks: mammiller cisimler ve hipokampus.
- Korona radiata: talamus ve serebral korteks.
- Kortikospinal yol: frontoparietal korteks ve omurilik.
- Unsinat fasikül: rostral temporal lob ve orbitofrontal korteks.
- İnferior longitudinal fasikül: oksipital extrastriate korteks ve temporal kutup/orta-alt temporal giruslar.
- Korpus kallozum: iki hemisferdeki homolog kortikal alanlar.
- Singulum: singulat girus içinde frontal, parietal, oksipital ve temporal loblarla ilişkili dağınık lifler.

Bu kayıtlar kaynakta tarif edilen anatomik kapsamı korur; tek tek CATLAS parselleri arasında yeni kenarlar, sinapslar, bağlantı ağırlıkları veya nedensel/yönlü sinyal akışı türetmez. Dört beyincik yolu ayrı adlarla kaydedilir. Denetleyici yalnızca kayıt şemasını ve kaynak izini denetler; bağımsız biyolojik doğrulama yapmaz.

Kaynak: Johnson et al. (2020), [Stereotaxic Diffusion Tensor Imaging White Matter Atlas for the in vivo Domestic Feline Brain](https://doi.org/10.3389/fnana.2020.00001).


## Etap 60 — connectome matrisi içe aktarma denetimi

`tools/audit_connectome_matrix.py`, ileride elde edilecek kaynaklı bir yapısal bağlantı matrisinin 151 düğüm, etiket, boyut, sayısal değer, negatif değer ve simetri bütünlüğünü denetler. JSON ve etiketli CSV kabul edilir. Köşegen değerleri kaynakta belirtilen konvansiyon doğrulanmadan sıfırlanmaz; sıfır olmayan değerler uyarı olarak raporlanır.

Johnson et al. (2020), 2 milyon streamline ve SIFT2 ağırlıklarıyla 151 CATLAS bölgesini düğüm olarak kullanan yapısal connectome oluşturduğunu bildirir. Cornell CC0 kaydının görünür dosya listesinde popülasyon haritaları, beyaz cevher maskeleri ve tractography dosyaları bulunur; 151×151 matris ayrı dosya olarak listelenmemiştir. Bu nedenle bu etap matrisi içe aktarmış değildir. Kaynak matris elde edilince dosya önce bu denetimden geçirilecek, kaynak etiketleri ve veri sürümü korunacaktır.

Denetim yazılım/veri biçimi tutarlılığını ölçer; biyolojik doğruluk, sinaps topolojisi veya yönlü sinyal akışı doğrulamaz. Testlerdeki küçük matrisler yalnızca sentetik yazılım fikstürleridir.

Kaynaklar: [Johnson et al. (2020)](https://doi.org/10.3389/fnana.2020.00001); [Cornell CC0 dataset](https://doi.org/10.7298/X48W3BHQ.2).


## Etap 61 — connectome kaynağı ve matris erişim durumu

`brain/original/cat-connectome-source-evidence.js`, Johnson et al. (2020) tarafından bildirilen yapısal connectome'un yöntem bilgisini ve yayımlanmış veri dosyalarının erişilebilirlik durumunu kaydeder. Makale sekiz yetişkin kedinin in-vivo DTI verisinden 2 milyon streamline ve SIFT2 ağırlıklarıyla 151 CATLAS düğümlü ağırlıklı/yönsüz matris oluşturulduğunu açıklar. Bağlantı güçleri seed ve target bölgelerinin voxel toplamlarıyla normalize edilmiştir.

Makalenin Figure 5'i matrisi görsel olarak gösterir. Supplementary Table S1 ise bölge başına etiket/lobar parselasyon ve merkezilik, derece, kümelenme katsayısı, strength gibi düğüm metriklerini içerir; çiftli kenar ağırlıklarının tam matrisi değildir. Cornell kaydının görünür CC0 dosya listesinde README, population maps, WM tract masks ve WM tract tractography arşivleri yer alır; ayrı sayısal 151×151 matris dosyası doğrulanmamıştır.

Bu nedenle Etap 61 yalnızca kaynak kanıtı ve erişilebilirlik denetimi ekler. Matris görselinden ağırlıklar okunmaz, eksik kenarlar tahmin edilmez ve gerçek sayısal matris içe aktarılmış gibi sunulmaz. Denetim sonucu `biologicalValidation: not_performed` olarak kalır.

Kaynak: Johnson et al. (2020), [makale](https://doi.org/10.3389/fnana.2020.00001); [Cornell CC0 veri kaydı](https://doi.org/10.7298/X48W3BHQ.2).

## Etap 62 — connectome düğüm ölçümleri için içe aktarma kapısı

Johnson et al. (2020) Supplementary Table S1, bölge kimliği/etiketi ve lobar parselasyonla birlikte betweenness centrality, degree, clustering coefficient ve strength gibi düğüm düzeyi ölçümler bildirir. Bu ölçümler bir düğümün ağ içindeki özet konumunu anlatır; tüm düğüm çiftleri arasındaki 151×151 kenar ağırlıklarını vermez.

`tools/audit_connectome_node_metrics.py` JSON/CSV girişleri için ayrı bir denetim kapısı sağlar. Kimlik tekrarı, eksik bölge bilgisi, sayısal geçerlilik, negatif ölçümler, degree tam sayı koşulu ve clustering coefficient aralığını denetler. Beklenen satır sayısı varsayılan olarak zorunlu değildir; gerçek tablo kapsamı doğrulanmadan 151 satır kabulü yapılmaz.

Bu araç yalnızca tablo biçimi ve kaynak izini denetler. Gerçek S1 dosyası henüz alınmadı; test fikstürleri sentetiktir. Kenar matrisi oluşturmaz ve biyolojik doğrulama yapmaz.

## Etap 63 — kaynak bölge numarası / CATLAS etiket çapraz eşleme

Johnson et al. (2020) makalesinin ek materyal bağlantısı Supplementary Table S1'i işaret eder. Makale bu tabloda bölge numarası, bölge etiketi, lobar parselasyon ve düğüm düzeyi bağlantı ölçümlerini sayar. S1 dosyası henüz indirilip doğrulanmadığından gerçek kaynak satırları projeye eklenmiş değildir.

`cat-connectome-catlas-crosswalk.js` yalnızca açıkça verilmiş kaynak bölge numarası ve CATLAS voxel değerlerini eşleştirir. Etiket ve yarıküre, `catlas-label-atlas.js` içindeki kaynak CATLAS.txt satırıyla tam uyuşmalıdır. Eşleme otomatik etiket benzerliği, satır sırası veya tahmini yarıküre üzerinden yapılmaz.

CATLAS etiket tablosunun 155 voxel satırı ile makalede connectome için bildirilen 151 düğüm farklı sayımlardır; doğrulanmış çapraz eşleme olmadan bunlar aynı kabul edilmez. Bu denetim yalnızca kimlik eşleşmesini kontrol eder; biyolojik doğrulama değildir.
