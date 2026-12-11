# DIGI-CAT davranış ve duyusal model doğrulama protokolü

## Amaç ve kapsam

Bu belge, DIGI-CAT'in yazılım davranış çıktılarının bağımsız kedi gözlemleriyle nasıl karşılaştırılacağını tanımlar. Protokol, modelin biyolojik bir beyin olduğunu veya kedinin iç durumlarını (açlık, duygu, niyet, bilinç) davranış videosundan doğrudan çıkardığını varsaymaz.

İki ayrı doğrulama sorusu birbirine karıştırılmamalıdır:

1. **Davranış sınıfı uyumu:** Modelin `eat`, `play`, `rest`, `explore` kararları, gözlemcinin açıkça etiketlediği davranış sınıfıyla ne ölçüde uyuşuyor?
2. **Duyusal kanal geçerliliği:** Görsel, işitsel, dokunsal, koku ve denge girdileri gerçekten ölçülmüş sensör/çevre verileriyle karşılaştırılabiliyor mu?

Birinci soruya ait davranış etiketi, ikinci sorunun duyusal girdisini tek başına doğrulamaz. Örneğin videoda “yemek yiyor” etiketi bulunması, kedinin açlık düzeyini veya koku yoğunluğunu ölçmez.

## Mevcut yazılım hattının gerçek kapsamı

- `validateCatObservationDataset()`, tür adı, kaynak künyesi, lisans, gözlem yöntemi, gözlemci ve kayıt alanlarını denetler.
- `evaluateCatObservationDataset()`, her kayıt için yeni bir beyin örneği oluşturur ve tek bir `step()` çağrısındaki eylemi gözlenen etiketle karşılaştırır. Bu nedenle mevcut değerlendirme **bağımsız tekil örneklerin karar uyumudur**; uzun süreli davranış dizisi, çevrimiçi öğrenme veya bireysel kedi gelişimi testi değildir.
- `adaptCrCdActionAnnotation()`, CRCD-act içindeki sınırlı bir eylem etiketi alt kümesini dört DIGI-CAT eylemine eşler. Video görüntüsünden `state`, `near` veya `stimuli` özelliklerini çıkarmaz. Bu özellikler bağımsız biçimde ölçülmeli/etiketlenmeli ve kaynakları kaydedilmelidir.
- `runCatBehaviorValidation()` içindeki dört senaryo deterministik yazılım regresyon kontrolüdür; gerçek kedi gözlem örneklemi değildir.

Bu ayrım raporlarda korunmalıdır. Mevcut evaluator bir eğitim/öğrenme hattı değildir; test verisinde model ağırlıkları ayarlanmaz.

## Veri kabul koşulları

Her veri kümesi için aşağıdaki bilgiler kaydedilmelidir:

- Tür: `Felis catus`.
- Kaynak başlığı, kalıcı URL/DOI ve sürüm.
- Lisans ve erişim/yeniden kullanım koşulları.
- Gözlem yöntemi (ör. çoklu kamera videosu, doğrudan gözlem, sensör kaydı).
- Etiketleyen kişi/kişiler ve kullanılan etogram sürümü.
- Kedi kimliği için anonim bir kod; oturum/çekim kimliği ve zaman aralığı.
- Etiket başlangıç/bitiş zamanı veya kareleri; belirsiz/karışık davranışlar için dışlama gerekçesi.
- Model girdilerinin her biri için ölçüm/etiket kaynağı, birim, dönüşüm, zaman eşlemesi ve eksik veri politikası.

Davranış etiketleri gözlenebilir eylemleri tanımlamalıdır. Açlık, korku, mutluluk, ağrı, niyet veya bilinç gibi iç durumlar, yalnızca davranış görüntüsünden kesin gerçek olarak etiketlenmemelidir. Bu alanlar için bağımsız ve uygun ölçüm/protokol yoksa veri kümesine eklenmez.

## Etiket eşleme kuralları

CRCD-act adaptörü şu sınırlı eşlemeleri yapar:

| Kaynak etiketi | DIGI-CAT sınıfı |
|---|---|
| Eating | eat |
| Object play | play |
| Locomotor play | play |
| Resting (lying down/loaf) | rest |
| Resting (sitting) | rest |
| Exploring the area or objects | explore |

Diğer etiketler otomatik olarak dört sınıftan birine zorlanmaz; dışlanır ve gerekçesi raporlanır. Etiketlerin birleştirilmesi bilgi kaybı yaratır. Bu nedenle kaynak etiket, orijinal sınıf, dışlanan etiket sayısı ve her sınıfın desteği raporda tutulmalıdır. Yeni bir eşleme eklenmeden önce etogram tanımları ve gözlenebilir davranışlar karşılaştırılmalıdır.

## CRCD-act için özel örneklem ve bölme notları

CRCD sürüm 1.1 kaydı 3 kediden ve 9 kameradan toplanan çoklu görüntü verisini tanımlar. CRCD-act, 30 saniyelik kliplerde her görünen kedi için baskın etkinliği ve yaklaşık başlangıç/bitiş karelerini işaretler. Karmaşık veya tek bir eyleme indirgenemeyen klipler incelemeye alınmış; benchmark raporlamasında en az 10 örneği bulunan eylem sınıfları kullanılmıştır. Makale, aynı klipteki her kedi için ayrı anotasyon yapılabildiğini belirtir; dolayısıyla tek klip birden fazla kedi kaydı üretebilir. Kaynak: Hartley ve diğerleri, 2026, Bölüm 3.4–3.5, https://arxiv.org/abs/2611.15601.

### Yayınlanan CRCD-act README şeması ve DIGI-CAT adaptörü

CRCD v1.1 arşivindeki README, CRCD-act için her klibe bir JSON dosyası tanımlar. JSON'un üst düzey alanları video_filename ve objects şeklindedir. objects içindeki "1", "2" gibi anahtarlar klip içindeki nesne/kedi kayıtlarını numaralandırır; bunlar klipler arasında kalıcı kedi kimliği değildir. Her nesnede cat_identity (README'de Ghostbuster, Clover veya Pumpkin), action, action_start_frame, action_end_frame, start_frame, end_frame ve frames alanları bulunur. frames, video kareleriyle eşleşen bounding-box kayıtlarını taşır; [0,0,0,0] ilgili karede kedinin görünmediğini belirtir. README ayrıca video, etiket ve açıklama dosyalarının ortak dosya adı kökünü kullandığını ve kliplerin yaklaşık 29 saniye/870 kare/30 fps olduğunu açıklar.

Klip dosya adındaki kamera_YYYY-MM-DD_HH-MM-SS_clip_... öneki kamera adını ve o kameranın kayıt oturumu başlangıç zamanını taşır. getCrCdRecordingSessionId() bu önekten kamera + kayıt başlangıç zamanını türetir. Bu değer yalnızca aynı kamera kaydının oturumunu tanımlar; farklı kameraların aynı gerçek dünya olayını çektiğini kanıtlayan ortak bir olay kimliği değildir. README, bölmenin klip düzeyinde yapıldığını ve aynı kayıttan ardışık kliplerin farklı bölümlere düşebileceğini de belirtir. Bu nedenle kaynakta verilen varsayılan train/val/test bölmesi, kendi başına kedi-bağımsız veya oturum-bağımsız test sayılmaz.

adaptCrCdActionAnnotation() gerçek cat_identity değerini korur, README biçimindeki dosya adından sessionId üretir ve yalnızca desteklenen eylem eşlemelerini dönüştürür. Eksik kedi kimliği, dosya adı şeması veya bağımsız özellik kaydı bulunan nesneler dışlanır. Adaptör video karelerinden state, near ya da stimuli çıkarmaz; bu girdiler bağımsız ölçüm/etiket gerektirir. README: https://zenodo.org/records/24133446 (CRCD v1.1, README.md).

Yayınlanan eylem dağılımında DIGI-CAT'in mevcut eşlemesi açısından görülen sayılar:
- Eating: 56
- Object play: 61
- Locomotor play: 2
- Resting (lying down/loaf): 365
- Resting (sitting): 142
- Exploring the area or objects: 327

Bu sayılar sınıfların belirgin biçimde dengesiz olduğunu gösterir. Özellikle yalnızca 2 örnekli Locomotor play, en az 10 örnek koşulunu karşılamaz; bunu benchmark sınıfı gibi raporlama. Dört sınıfa birleştirme de kaynak etiket dağılımını ve bilgi kaybını ayrıca göstermelidir. Makaledeki tüm etogram eylemleri, CRCD-act içindeki bu altı eşlemeyle aynı şey değildir. README'de dosya adı bileşenleri ve `cat_identity` alanı açıklanmıştır; ancak kamera oturumu kimliği, farklı kameralar arasında ortak olay kimliği olarak yorumlanmamalıdır. JSON içindeki nesne anahtarları da kalıcı kedi kimliği değildir; bunun için `cat_identity` kullanılmalıdır. Makaledeki ardışık parça meta verisi daha uzun sahne bağlamını destekler, fakat tek başına kedi-bağımsız test bölmesi oluşturmaz.

CRCD'de yalnızca üç kedi bulunması, kedi bazında ayrılmış testin çok sınırlı olacağı anlamına gelir. Kedi kimliği ve oturum bilgisi kaynak anotasyon/README'den doğrulanmadan kayıtları rastgele bölme. Mevcut `validateCatObservationSplit()` fonksiyonu, kendisine verilen kedi ve oturum kimliklerinin kümeler arasında çakışmadığını denetler; kaynakta bulunmayan kimlikleri üretmez ve tek başına temsili genelleme kanıtı sağlamaz. Eğer güvenilir oturum kimliği çıkarılamıyorsa, bağımsız oturum testi yapılmış gibi raporlama.

CRCD'nin davranış etiketleri duyusal girdileri veya içsel duygusal durumları ölçmez. Poz/segmentasyon anotasyonları görünür beden noktaları ve görüntü maskeleri sağlar; bunlar kalibre edilmiş işitme, koku, dokunma veya vestibüler ölçüm değildir. CRCD sürüm 1.1 dosya arşivinin README'si, gerçek anotasyon şeması ve lisans koşulları yerel işleme başlamadan önce ayrıca incelenmelidir.

## Önerilen deney tasarımı

1. **Protokolü önceden sabitle:** Model sürümünü/commit SHA'sını, giriş dönüşümlerini, sınıf eşlemesini, dışlama kurallarını ve başarı ölçütlerini veri test edilmeden önce kaydet.
2. **Kayıtları bağımsız böl:** Aynı kedinin aynı oturumundan veya aynı video klibinden gelen ilişkili kareleri farklı veri bölümlerine dağıtma. Mümkünse eğitim/ayar ve test bölümlerini kedi kimliği ve oturum düzeyinde ayır.
3. **Test kümesini kilitle:** Test etiketlerini veya sonuçlarını model kurallarını, katsayılarını ya da eşikleri ayarlamak için kullanma. Ayar yapıldıysa yeni, daha önce görülmemiş bir test kümesi gerekir.
4. **Özellikleri bağımsız üret:** `state`, `near`, `stimuli` değerlerinin kaynağını belirt. Video eylem etiketini, model girdisi olarak yeniden kullanıp sonra aynı etikete karşı başarı iddiasında bulunma.
5. **Karşılaştırma taban çizgileri kullan:** En sık görülen sınıf taban çizgisi ve açıkça tanımlanmış basit kural tabanlı taban çizgisiyle aynı test kayıtlarında karşılaştır.
6. **Tekrarlanabilirliği sağla:** Kod SHA'sı, veri sürümü, kayıt kimlikleri, dışlamalar, parametreler ve çalıştırma komutunu sakla.
7. **Bağımsız etiket kontrolü:** Mümkünse kayıtların bir bölümünü iki gözlemci birbirinden bağımsız etiketlesin. Gözlemciler arası uyumu model başarısından ayrı raporla.

## Raporlanacak ölçütler

Asgari rapor:

- Kedi sayısı, oturum sayısı, kayıt/segment sayısı ve her sınıfın örnek sayısı.
- Dışlanan kayıt sayısı ve nedenleri.
- Dört sınıf için karışıklık matrisi.
- Genel doğruluk, geçersiz model çıktısı sayısı, dengeli doğruluk, sınıf başına precision/recall/F1, macro-F1 ve Cohen kappa. Geçersiz eylem çıktıları karışıklık matrisinde `__invalid__` sütununa yazılır; gözlenen sınıfın desteğinden düşürülmez ve doğru tahmin sayılmaz. Dengeli doğruluk yalnızca test örnekleminde en az bir gerçek etiketi bulunan sınıfların recall ortalamasıdır; `balancedAccuracyClassCount` ve `unsupportedClasses` ile kapsamı ayrıca raporla. Sabit dört sınıf üzerinden hesaplanan `macroF1` ise örneği olmayan sınıfları sıfır F1 ile içerir; iki ölçüt aynı anlama gelmez.
- Veri bölme yöntemi ve bağımsız testte kullanılan kedi/oturum sayısı.
- Mümkünse kedi/oturum kümelerini koruyan bootstrap ile belirsizlik aralıkları; tek tek kareleri bağımsız örnek sayarak yapay biçimde dar aralık üretme.
- Başarısızlık örnekleri, etiket belirsizliği ve veri kümesinin temsil etmediği koşullar.

Tek bir veri kümesindeki skor, tüm kedilere genellenebilir doğruluk veya biyolojik gerçekçilik kanıtı değildir.

## Duyusal kanallar için ayrı doğrulama

Duyusal kanal iddiası ancak uygun referans verisi mevcutsa değerlendirilmelidir:

- Görme: görüntü/kamera girdisi, görünürlük ve örtülme bilgisi, zaman damgası.
- İşitme: kalibre edilmiş mikrofon kaydı, örnekleme özellikleri ve ses olay etiketleri.
- Dokunma: tanımlı temas/basınç ölçümü veya açıkça kodlanmış gözlem protokolü.
- Koku: kalibre edilmiş koku sensörü veya kontrollü ve belgelenmiş uyaran protokolü; yalnızca mama mesafesi koku ölçümü değildir.
- Denge: uygun hareket/vestibüler ölçüm veya etiketli postür verisi; yalnızca eylem etiketi vestibüler sinyal değildir.

Her kanal için referans ölçüm, zaman eşlemesi, birim, kalibrasyon, eksik veri ve belirsizlik raporlanmalıdır. Bu veriler yoksa kanal “doğrulandı” olarak değil, “yazılım vekil girdisi; henüz ampirik olarak doğrulanmadı” olarak sunulur.

## Veri lisansı ve etik kullanım

`data/external-datasets.json` içindeki lisans ve kullanım notları her veri indirme/işleme öncesi yeniden kontrol edilmelidir. CRCD kaydı CC BY-NC-ND 4.0 olarak listelenmiştir ve proje kaydı hak/erişim incelemesi gerektirir; kaynak videoları, etiketleri veya uyarlanmış türevleri yeniden dağıtma izni varsayılmaz. Yalnızca gerekli küçük veri alt kümesini kullan; kaynak atfını, lisansını ve erişim tarihini sakla. Hayvanlara müdahale veya deney yapılması bu protokolün parçası değildir.

## Başarı iddiasının sınırı

Bu protokol tamamlandığında söylenebilecek en güçlü ifade, belirli ve lisansı uygun bir test örnekleminde, sabitlenmiş model sürümünün gözlenebilir eylem etiketleriyle belirli ölçüde uyuştuğudur. Bu sonuç; bilinç, duygu, niyet, gerçek kedi duyusal deneyimi, klinik yeterlilik veya biyolojik beyin eşdeğerliği kanıtlamaz.
