const REQUIRED_METRICS = [
  "betweenness_centrality",
  "degree",
  "participation_coefficient",
  "clustering_coefficient"
];

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i], next = text[i + 1];
    if (char === '"' && quoted && next === '"') { cell += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i++;
      row.push(cell); cell = "";
      if (row.some(value => value !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw new Error("CSV içinde kapanmamış tırnak var.");
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  if (!rows.length) throw new Error("CSV boş.");
  const headers = rows.shift();
  if (new Set(headers).size !== headers.length) throw new Error("CSV başlıkları tekrarlanıyor.");
  return rows.map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
}

export function buildCatlasRegionMetrics(crosswalkCsv, metricsCsv, expectedRows = 151) {
  const crosswalk = parseCsv(crosswalkCsv);
  const metrics = parseCsv(metricsCsv);
  const byRegion = new Map();
  for (const row of metrics) {
    const number = Number(row.region_number);
    if (!Number.isInteger(number) || number < 1 || byRegion.has(number)) {
      throw new Error("S1 bölge numarası geçersiz veya yinelenmiş.");
    }
    for (const key of REQUIRED_METRICS) {
      if (!Number.isFinite(Number(row[key]))) throw new Error("S1 ölçüm alanı sayısal değil: " + key);
    }
    byRegion.set(number, row);
  }
  const byVoxel = new Map();
  for (const link of crosswalk) {
    const number = Number(link.source_region_number);
    const voxel = Number(link.catlas_voxel_value);
    if (!Number.isInteger(number) || !Number.isInteger(voxel) || byVoxel.has(voxel)) {
      throw new Error("CATLAS voxel veya S1 bölge eşlemesi geçersiz/yinelenmiş.");
    }
    const metric = byRegion.get(number);
    if (!metric || metric.label !== link.source_label) throw new Error("S1 satırı ile crosswalk etiketi uyuşmuyor.");
    byVoxel.set(voxel, Object.freeze({
      sourceRegionNumber: number,
      sourceLabel: link.source_label,
      lobeParcellation: metric.lobe_parcellation,
      betweennessCentrality: Number(metric.betweenness_centrality),
      degree: Number(metric.degree),
      participationCoefficient: Number(metric.participation_coefficient),
      clusteringCoefficient: Number(metric.clustering_coefficient)
    }));
  }
  if (crosswalk.length !== expectedRows || byRegion.size !== expectedRows || byVoxel.size !== expectedRows) {
    throw new Error("Beklenen " + expectedRows + " S1/CATLAS bölgesinin tamamı eşlenmedi.");
  }
  return byVoxel;
}

export function formatCatlasRegionMetrics(metric) {
  if (!metric) return "Bu CATLAS etiketi için S1 düğüm ölçümü bulunmuyor.";
  return [
    "Johnson S1 bölgesi: " + metric.sourceLabel + " (#" + metric.sourceRegionNumber + ")",
    "Lobar sınıf: " + metric.lobeParcellation,
    "Betweenness centrality: " + metric.betweennessCentrality,
    "Degree: " + metric.degree,
    "Participation coefficient: " + metric.participationCoefficient,
    "Clustering coefficient: " + metric.clusteringCoefficient,
    "Kaynak: Johnson et al. (2020), S1 ek tablosu. Bunlar düğüm ölçümleridir; sinaptik ağırlık veya duygu ölçümü değildir."
  ].join("\\n");
}
