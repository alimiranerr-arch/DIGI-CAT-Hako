/**
 * Etap 63 — explicit region-number to CATLAS label crosswalk audit.
 *
 * The Johnson et al. Supplementary Table S1 and its explicit CATLAS identifier
 * crosswalk are stored under datasets/. This module audits supplied rows; it does
 * not load the CSV itself and never guesses hemisphere, label identity, or row order.
 * A successful identifier audit is not biological connectivity validation.
 */
import { CATLAS_LABEL_ATLAS } from "./catlas-label-atlas.js";

export function auditCatConnectomeCatlasCrosswalk(
  rows,
  { expectedRows = null, atlas = CATLAS_LABEL_ATLAS } = {},
) {
  const errors = [];
  const warnings = [];
  const sourceRegionNumbers = new Set();
  const atlasVoxelValues = new Set();
  const atlasRows = new Map((atlas?.rows || []).map((row) => [row.voxelValue, row]));

  if (!Array.isArray(rows)) {
    errors.push({ code: "invalid_rows", message: "Crosswalk rows must be an array." });
    rows = [];
  }
  if (expectedRows !== null && (!Number.isSafeInteger(expectedRows) || expectedRows < 1)) {
    errors.push({ code: "invalid_expected_rows", message: "expectedRows must be a positive safe integer or null." });
  }
  if (!Array.isArray(atlas?.rows) || atlasRows.size !== atlas.rows.length) {
    errors.push({ code: "invalid_atlas_label_table", message: "CATLAS label rows must have unique voxel values." });
  }

  rows.forEach((row, index) => {
    const rowNumber = index + 1;
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      errors.push({ code: "invalid_crosswalk_row", row: rowNumber, message: "Each crosswalk row must be an object." });
      return;
    }

    const sourceNumber = row.sourceRegionNumber;
    const voxelValue = row.catlasVoxelValue;
    if (!Number.isSafeInteger(sourceNumber) || sourceNumber < 1) {
      errors.push({ code: "invalid_source_region_number", row: rowNumber, message: "sourceRegionNumber must be a positive integer." });
    } else if (sourceRegionNumbers.has(sourceNumber)) {
      errors.push({ code: "duplicate_source_region_number", row: rowNumber, message: "Source region numbers must be unique." });
    } else {
      sourceRegionNumbers.add(sourceNumber);
    }

    if (!Number.isSafeInteger(voxelValue) || !atlasRows.has(voxelValue)) {
      errors.push({ code: "unknown_catlas_voxel_value", row: rowNumber, message: "catlasVoxelValue must identify an existing CATLAS label row." });
      return;
    }
    if (atlasVoxelValues.has(voxelValue)) {
      errors.push({ code: "duplicate_catlas_voxel_value", row: rowNumber, message: "Each CATLAS voxel label can be mapped at most once." });
    } else {
      atlasVoxelValues.add(voxelValue);
    }

    const atlasRow = atlasRows.get(voxelValue);
    if (String(row.label ?? "").trim() !== atlasRow.label) {
      errors.push({ code: "catlas_label_mismatch", row: rowNumber, message: "Supplied label does not exactly match the selected CATLAS voxel label." });
    }
    if (String(row.hemisphere ?? "").trim() !== atlasRow.hemisphere) {
      errors.push({ code: "catlas_hemisphere_mismatch", row: rowNumber, message: "Supplied hemisphere does not exactly match the selected CATLAS voxel label." });
    }
    if (!String(row.lobarParcellation ?? "").trim()) {
      errors.push({ code: "missing_lobar_parcellation", row: rowNumber, message: "lobarParcellation is required from the source table." });
    }
  });

  if (expectedRows !== null && rows.length !== expectedRows) {
    errors.push({
      code: "row_count_mismatch",
      expected: expectedRows,
      actual: rows.length,
      message: "Crosswalk row count does not match expectedRows.",
    });
  }
  if (rows.length === 0) {
    warnings.push({
      code: "no_source_crosswalk_supplied",
      message: "No source-to-CATLAS mapping has been imported; no region alignment is claimed.",
    });
  }

  return Object.freeze({
    schema: "digicat-connectome-catlas-crosswalk-audit-1.0",
    valid: errors.length === 0,
    errors: Object.freeze(errors),
    warnings: Object.freeze(warnings),
    summary: Object.freeze({
      suppliedRows: rows.length,
      uniqueSourceRegionNumbers: sourceRegionNumbers.size,
      uniqueCatlasVoxelValues: atlasVoxelValues.size,
      expectedRows,
      atlasLabelRows: atlasRows.size,
      sourceTableImported: rows.length > 0 && errors.length === 0,
    }),
    biologicalValidation: "not_performed",
    interpretation: "This checks explicit identifier alignment only; it does not infer missing mappings or validate biological connectivity.",
  });
}
