// DIGI-CAT anatomical region reference for the domestic cat brain.
// Functional descriptions are broad mammalian neuroanatomy; not every boundary is
// equally mapped in cats, and this file does not claim region-specific cell counts.
export const CAT_REGION_ATLAS = Object.freeze({
  species: "Felis catus",
  countPolicy: "Use cat-neuron-atlas.js only where a cat-specific estimate is available; do not split aggregate counts without evidence.",
  regions: Object.freeze({
    cerebral_cortex: { label: "Serebral korteks", system: "forebrain", role: "Duyusal bilgilerin yorumlanması, öğrenme, karar verme ve istemli davranışların üst düzey işlenmesi.", subregions: ["frontal", "parietal", "temporal", "occipital"] },
    frontal_cortex: { label: "Frontal korteks", system: "cerebral_cortex", role: "Hedefe yönelik davranış, hareket planlama ve davranış kontrolüne katkı sağlar." },
    parietal_cortex: { label: "Parietal korteks", system: "cerebral_cortex", role: "Dokunma ve vücut konumuna ilişkin duyusal bilgileri birleştirir." },
    temporal_cortex: { label: "Temporal korteks", system: "cerebral_cortex", role: "İşitsel bilgilerin ve bazı karmaşık duyusal örüntülerin işlenmesine katılır." },
    occipital_cortex: { label: "Oksipital korteks", system: "cerebral_cortex", role: "Görsel bilgilerin işlenmesinde temel kortikal alanlardan biridir." },
    thalamus: { label: "Talamus", system: "diencephalon", role: "Koku dışındaki birçok duyusal bilginin kortekse aktarımını ve düzenlenmesini sağlar; motor döngülere de katılır." },
    hypothalamus: { label: "Hipotalamus", system: "diencephalon", role: "Açlık, susuzluk, vücut sıcaklığı, hormon düzeni ve iç dengeyi koordine eder." },
    hippocampus: { label: "Hipokampus", system: "limbic_network", role: "Yeni anıların oluşumu ve mekânsal bellekte önemli rol oynar." },
    amygdala: { label: "Amigdala", system: "limbic_network", role: "Duygusal önem, tehdit değerlendirmesi ve öğrenilmiş duygusal tepkilerde rol alır." },
    basal_ganglia: { label: "Bazal gangliyonlar", system: "subcortical", role: "Hareket seçimi, davranış başlatma ve alışkanlık döngülerini düzenler." },
    cerebellum: { label: "Beyincik", system: "hindbrain", role: "Hareket zamanlaması, denge, koordinasyon ve motor öğrenmeye katkı sağlar." },
    midbrain: { label: "Orta beyin", system: "brainstem", role: "Görsel-işitsel yönelme, hareket kontrolü ve uyanıklık devrelerine katılır." },
    pons: { label: "Pons", system: "brainstem", role: "Beyin bölgeleri arasında iletişime ve uyku-solunum düzenlemesine katkı sağlar." },
    medulla: { label: "Omurilik soğanı", system: "brainstem", role: "Solunum, kalp-damar ve temel yaşamsal refleksleri düzenleyen devreleri içerir." },
    olfactory_bulb: { label: "Koku soğancığı", system: "sensory", role: "Burundan gelen koku bilgisinin ilk merkezi sinir sistemi işleme duraklarından biridir." },
    spinal_cord: { label: "Omurilik", system: "central_nervous_system", role: "Beyin ile beden arasında sinyal taşır ve hızlı refleks devreleri içerir." }
  }),
  notes: [
    "Beyin bölgeleri tek başlarına çalışmaz; işlevler dağıtık ağlar tarafından yürütülür.",
    "Bu atlas bir anatomi ve işlev referansıdır; tek başına biyolojik doku simülasyonu değildir.",
    "Kedide her alt bölgenin ayrı nöron sayısı mevcut nicel atlas çalışmasında raporlanmamıştır."
  ]
});
