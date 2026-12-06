// DIGI-CAT biological cell-type reference.
// Cell categories and roles are established mammalian neurobiology.
// Cat-specific whole-brain counts for each category are not supplied here;
// do not interpret these descriptions as measured feline cell counts.
export const CAT_CELL_ATLAS = Object.freeze({
  species: "Felis catus",
  countStatus: "cat_specific_counts_not_available_in_current_reference",
  cellTypes: Object.freeze({
    excitatory_neurons: {
      label: "Uyarıcı nöronlar",
      family: "neuron",
      role: "Bağlantı kurdukları hücrelerin etkinliğini artıran sinyaller taşır.",
      commonSignal: "glutamate",
      modeled: "action_and_region_activity"
    },
    inhibitory_neurons: {
      label: "Baskılayıcı nöronlar",
      family: "neuron",
      role: "Sinir ağındaki etkinliği sınırlar ve zamanlamayı düzenler.",
      commonSignal: "GABA",
      modeled: "inhibitory_signal_metadata"
    },
    sensory_neurons: {
      label: "Duyusal nöronlar",
      family: "neuron",
      role: "Duyu organlarından gelen bilgiyi sinir sistemine taşır.",
      commonSignal: "electrical_and_chemical_signals",
      modeled: "sensory_inputs"
    },
    motor_neurons: {
      label: "Motor nöronlar",
      family: "neuron",
      role: "Kaslara hareket komutlarının iletilmesinde görev alır.",
      commonSignal: "electrical_and_chemical_signals",
      modeled: "motor_region_activity"
    },
    astrocytes: {
      label: "Astrositler",
      family: "glia",
      role: "Nöronların çevresini, kimyasal dengesini ve sinaps desteğini düzenler.",
      modeled: "support_cell_reference_only"
    },
    oligodendrocytes: {
      label: "Oligodendrositler",
      family: "glia",
      role: "Merkezi sinir sistemindeki aksonların çevresinde miyelin oluşturur.",
      modeled: "myelin_support_reference_only"
    },
    microglia: {
      label: "Mikroglia",
      family: "glia",
      role: "Merkezi sinir sisteminin bağışıklık gözetimi ve hücresel temizlik görevlerine katılır.",
      modeled: "immune_support_reference_only"
    },
    ependymal_cells: {
      label: "Ependim hücreleri",
      family: "glia_like_support",
      role: "Beyin ventriküllerini döşer; beyin-omurilik sıvısı sistemiyle ilişkilidir.",
      modeled: "ventricle_support_reference_only"
    }
  }),
  notes: [
    "Bu sınıflandırma hücre türlerinin genel memeli sinir sistemi görevlerini açıklar.",
    "Her türün kedideki toplam sayısı burada bilinmiyor ve tahmin edilerek doldurulmadı.",
    "Glia hücreleri nöron değildir; sinir sisteminin destek ve düzenleme hücreleridir."
  ]
});
