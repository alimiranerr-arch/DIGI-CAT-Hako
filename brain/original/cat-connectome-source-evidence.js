/**
 * Etap 61 — source availability audit for the published feline structural connectome.
 *
 * This registry distinguishes the article's reported matrix from the files that are
 * actually listed in the public Cornell dataset record. It intentionally contains
 * no fabricated adjacency weights and does not reconstruct values from a figure.
 */

export const CAT_CONNECTOME_SOURCE_EVIDENCE = Object.freeze({
  schema: "digicat-connectome-source-evidence-1.0",
  source: Object.freeze({
    id: "johnson-2020-feline-dti-connectome",
    citation: "Johnson et al. (2020), Stereotaxic Diffusion Tensor Imaging White Matter Atlas for the in vivo Domestic Feline Brain",
    doi: "10.3389/fnana.2020.00001",
    articleUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7026623/",
    datasetUrl: "https://doi.org/10.7298/X48W3BHQ.2",
    datasetLicense: "CC0-1.0",
    cohort: "eight neurologically normal mature domestic cats",
    method: "in-vivo diffusion MRI tractography",
  }),
  matrix: Object.freeze({
    status: "reported_and_visualized",
    representation: "weighted_undirected_structural_connectivity_matrix",
    nodeAtlas: "CATLAS",
    nodeCount: 151,
    streamlineCount: 2000000,
    streamlineWeighting: "SIFT2",
    normalization: "connection strength divided by the sum of voxel counts in seed and target regions",
    articlePresentation: "Figure 5 displays the whole-brain weighted undirected matrix",
    numericMatrixFile: "not_identified_in_verified_Cornell_file_listing",
    importedIntoProject: false,
  }),
  supplementaryTable: Object.freeze({
    id: "supplementary-table-s1",
    status: "available_as_article_supplement",
    contents: Object.freeze([
      "region number",
      "region label",
      "lobe parcellation",
      "betweenness centrality",
      "degree",
      "participation coefficient",
      "clustering coefficient",
    ]),
    captionDescription: "betweenness centrality, degree of connectivity, clustering coefficient and strength",
    captionHeaderMismatch: "The caption mentions strength, while the visible table header shows participation coefficient and no separate strength column.",
    rawValueAnomalies: Object.freeze([
      Object.freeze({ regionNumber: 6, label: "CNB", printedClusteringCoefficient: 1.14 }),
      Object.freeze({ regionNumber: 109, label: "PFdlR", printedClusteringCoefficient: 1.14 }),
    ]),
    representsPairwiseAdjacencyMatrix: false,
    recordCount: 151,
    note: "Node-level metrics transcribed from the visible PDF table headers; source label discrepancies are preserved and flagged."
  }),
  supplementaryAsset: Object.freeze({
    id: "johnson-2020-supplementary-data-file",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/instance/7026623/bin/Table_1.pdf",
    format: "pdf",
    reportedSizeBytes: 178500,
    linkedFromArticleSupplementaryMaterialSection: true,
    contentRetrievedAndInspected: true,
    expectedContent: "supplementary-table-s1-node-level-connectivity-metrics",
    retrievalEvidence: Object.freeze({
      provider: "Europe PMC",
      method: "supplementaryFiles",
      transport: "REST GET",
      requestId: "PMC7026623",
      httpStatus: 200,
      archiveBytes: 870191,
      archiveSha256: "84cf0ca81636e5103ccdccad971926b1c4c963bfbf9f7d0e048e254221428096",
      pdfBytes: 182829,
      pdfSha256: "1bd9275e7d628142c9a748447fbdc642ddff4f1bbfa5799149cb42e69eeb4040",
      pdfPages: 6,
      extractedTextCharacters: 5958,
      recordCount: 151,
      liveRetrievalTested: true,
    }),
    accessRoutes: Object.freeze([
      Object.freeze({
        provider: "Europe PMC",
        method: "getSupplementaryFiles",
        transport: "SOAP",
        requestId: "PMC7026623",
        response: "ZIP attachment",
        documentationUrl: "https://dev.europepmc.org/docs/EBI_Europe_PMC_Web_Service_Reference.pdf",
        documentationStatus: "officially_documented",
        liveRetrievalTested: false,
      }),
      Object.freeze({
        provider: "Europe PMC",
        method: "supplementaryFiles",
        transport: "REST GET",
        requestId: "PMC7026623",
        response: "ZIP archive",
        documentationUrl: "https://www.ebi.ac.uk/europepmc/webservices/rest/PMC7026623/supplementaryFiles",
        documentationStatus: "official_rest_endpoint",
        liveRetrievalTested: true,
      }),
    ]),
  }),
  cornellFiles: Object.freeze([
    "Johnson_FelineWhiteMatterAtlas_Readme_2019.txt",
    "Johnson_etal_2019_Population_maps.zip",
    "Johnson_etal_2019_WMtract_masks.zip",
    "Johnson_etal_2019_WMtract_trk.zip",
  ]),
  limitations: Object.freeze([
    "The Cornell record's visible file listing does not identify a standalone numeric connectivity matrix.",
    "The article's matrix is shown as a figure; image colors are not a reliable substitute for original numeric edge weights.",
    "Supplementary Table S1 reports node-level metrics, not every pairwise edge weight.",
    "No adjacency weights are inferred, digitized, synthesized, or imported by this registry.",
    "The cohort and DTI method limit generalization beyond the reported study.",
  ]),
});

export function auditCatConnectomeSourceEvidence(evidence = CAT_CONNECTOME_SOURCE_EVIDENCE) {
  const errors = [];
  const warnings = [];
  const source = evidence?.source;
  const matrix = evidence?.matrix;
  const table = evidence?.supplementaryTable;
  const supplement = evidence?.supplementaryAsset;

  if (evidence?.schema !== "digicat-connectome-source-evidence-1.0") {
    errors.push({ code: "unsupported_schema", message: "Unsupported connectome source evidence schema." });
  }
  if (!source?.id || !source?.doi || !source?.articleUrl || !source?.datasetUrl) {
    errors.push({ code: "missing_source_provenance", message: "Article and dataset provenance are required." });
  }
  if (source?.datasetLicense !== "CC0-1.0") {
    errors.push({ code: "dataset_license_mismatch", message: "The verified Cornell dataset license label must remain CC0-1.0." });
  }
  if (matrix?.nodeAtlas !== "CATLAS" || matrix?.nodeCount !== 151) {
    errors.push({ code: "matrix_node_metadata_mismatch", message: "The article reports 151 CATLAS nodes." });
  }
  if (matrix?.streamlineCount !== 2000000 || matrix?.streamlineWeighting !== "SIFT2") {
    errors.push({ code: "matrix_method_metadata_mismatch", message: "The reported connectome method metadata has changed." });
  }
  if (matrix?.representation !== "weighted_undirected_structural_connectivity_matrix") {
    errors.push({ code: "matrix_representation_mismatch", message: "The article describes a weighted undirected matrix." });
  }
  if (matrix?.importedIntoProject !== false) {
    errors.push({ code: "unsupported_matrix_import_claim", message: "No source matrix has been imported into the project." });
  }
  if (matrix?.numericMatrixFile !== "not_identified_in_verified_Cornell_file_listing") {
    errors.push({ code: "unsupported_numeric_matrix_file_claim", message: "A standalone numeric matrix file has not been verified in the Cornell listing." });
  }
  if (table?.representsPairwiseAdjacencyMatrix !== false) {
    errors.push({ code: "supplementary_table_misclassified", message: "Supplementary Table S1 contains node metrics, not pairwise adjacency weights." });
  }
  if (supplement?.url !== "https://pmc.ncbi.nlm.nih.gov/articles/instance/7026623/bin/Table_1.pdf"
    || supplement?.format !== "pdf"
    || supplement?.reportedSizeBytes !== 178500
    || supplement?.linkedFromArticleSupplementaryMaterialSection !== true) {
    errors.push({ code: "supplementary_asset_metadata_mismatch", message: "The linked supplementary PDF metadata must match the article record." });
  }
  if (supplement?.contentRetrievedAndInspected !== true) {
    errors.push({ code: "supplement_content_inspection_missing", message: "The supplementary PDF was retrieved and visually/textually inspected; this status must remain recorded." });
  }
  const retrieval = supplement?.retrievalEvidence;
  if (!retrieval
    || retrieval.provider !== "Europe PMC"
    || retrieval.method !== "supplementaryFiles"
    || retrieval.transport !== "REST GET"
    || retrieval.requestId !== "PMC7026623"
    || retrieval.httpStatus !== 200
    || retrieval.archiveSha256 !== "84cf0ca81636e5103ccdccad971926b1c4c963bfbf9f7d0e048e254221428096"
    || retrieval.pdfSha256 !== "1bd9275e7d628142c9a748447fbdc642ddff4f1bbfa5799149cb42e69eeb4040"
    || retrieval.pdfPages !== 6
    || retrieval.recordCount !== 151
    || retrieval.liveRetrievalTested !== true) {
    errors.push({ code: "supplement_retrieval_evidence_mismatch", message: "The successful Europe PMC REST retrieval evidence must match the archived artifact." });
  }
  const soapRoute = supplement?.accessRoutes?.find(route => route?.provider === "Europe PMC" && route?.method === "getSupplementaryFiles");
  const restRoute = supplement?.accessRoutes?.find(route => route?.provider === "Europe PMC" && route?.method === "supplementaryFiles");
  if (!soapRoute
    || soapRoute.transport !== "SOAP"
    || soapRoute.requestId !== "PMC7026623"
    || soapRoute.response !== "ZIP attachment"
    || soapRoute.documentationStatus !== "officially_documented"
    || soapRoute.liveRetrievalTested !== false
    || !soapRoute.documentationUrl
    || !restRoute
    || restRoute.transport !== "REST GET"
    || restRoute.requestId !== "PMC7026623"
    || restRoute.response !== "ZIP archive"
    || restRoute.documentationStatus !== "official_rest_endpoint"
    || restRoute.liveRetrievalTested !== true
    || !restRoute.documentationUrl) {
    errors.push({ code: "supplementary_access_route_mismatch", message: "The SOAP documentation and successful REST retrieval route must be distinguished." });
  }
  if (table?.recordCount !== 151
    || !table?.captionHeaderMismatch
    || !Array.isArray(table?.rawValueAnomalies)
    || table.rawValueAnomalies.length !== 2) {
    errors.push({ code: "supplementary_table_transcription_metadata_mismatch", message: "The 151-row transcription and source-header discrepancies must remain documented." });
  }
  if (!Array.isArray(evidence?.cornellFiles) || evidence.cornellFiles.length !== 4) {
    errors.push({ code: "cornell_file_inventory_mismatch", message: "The verified visible Cornell listing contains four named files." });
  }
  if (matrix?.status === "reported_and_visualized" && matrix?.importedIntoProject === false) {
    warnings.push({ code: "matrix_not_imported", message: "The published matrix is reported and visualized, but its original numeric edge-weight file has not been verified or imported." });
  }

  return Object.freeze({
    schema: "digicat-connectome-source-audit-1.0",
    valid: errors.length === 0,
    errors: Object.freeze(errors),
    warnings: Object.freeze(warnings),
    summary: Object.freeze({
      nodeCount: matrix?.nodeCount ?? null,
      streamlineCount: matrix?.streamlineCount ?? null,
      cornellFileCount: Array.isArray(evidence?.cornellFiles) ? evidence.cornellFiles.length : null,
      matrixImported: matrix?.importedIntoProject === true,
      supplementaryTableIsAdjacencyMatrix: table?.representsPairwiseAdjacencyMatrix === true,
      supplementaryPdfLinked: Boolean(supplement?.url),
      supplementaryPdfInspected: supplement?.contentRetrievedAndInspected === true,
    }),
    biologicalValidation: "not_performed",
    interpretation: "This is a source-availability and claim-consistency audit, not a biological validation or matrix reconstruction.",
  });
}
