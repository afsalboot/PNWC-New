import { readSheet } from "read-excel-file/browser";
import writeExcelFile from "write-excel-file/browser";
import { categories, conditions } from "./constants";

export const equipmentImportStorageKey = "pnwcBulkEquipmentImport";

export const equipmentImportFields = [
  { key: "name", label: "Equipment Name", required: true },
  { key: "code", label: "Code" },
  { key: "category", label: "Category" },
  { key: "totalStock", label: "Total Stock" },
  { key: "availableStock", label: "Available Stock" },
  { key: "condition", label: "Condition" },
  { key: "status", label: "Status" },
  { key: "description", label: "Description" },
];

// Keep the downloadable templates aligned with the Add Equipment modal. Image
// is intentionally omitted because file/image uploads are not spreadsheet data.
export const equipmentTemplateFields = [
  "name",
  "code",
  "category",
  "totalStock",
  "availableStock",
  "condition",
  "status",
  "description",
];

export const sampleRows = [
  {
    name: "Wheelchair Standard",
    code: "PNWC-01001",
    category: "Wheelchair",
    totalStock: 5,
    availableStock: 5,
    condition: "Good",
    status: "Available",
    description: "Foldable wheelchair",
  },
  {
    name: "Hospital Bed",
    code: "PNWC-01002",
    category: "Hospital Bed",
    totalStock: 2,
    availableStock: 2,
    condition: "Excellent",
    status: "Available",
    description: "Manual adjustable bed",
  },
];

export function autoMapHeaders(headers) {
  return equipmentImportFields.reduce((mapping, field) => {
    const normalizedField = normalizeKey(field.key);
    const header = headers.find((item) => normalizeKey(item) === normalizedField || normalizeKey(item) === normalizeKey(field.label));
    return { ...mapping, [field.key]: header || "" };
  }, {});
}

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const MAX_IMPORT_ROWS = 2_000;
const MAX_IMPORT_COLUMNS = 50;

export async function parseSpreadsheetFile(file) {
  if (file.size > MAX_IMPORT_BYTES) throw new Error("Import files must be 5MB or smaller.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "csv") return parseCsvRows(await file.text());
  if (extension !== "xlsx") throw new Error("Only CSV and XLSX files are supported.");

  const matrix = await readSheet(await file.arrayBuffer());
  if (matrix.length > MAX_IMPORT_ROWS + 1 || matrix.some((row) => row.length > MAX_IMPORT_COLUMNS)) {
    throw new Error(`Import files are limited to ${MAX_IMPORT_ROWS} rows and ${MAX_IMPORT_COLUMNS} columns.`);
  }
  const headers = (matrix.shift() || []).map((value) => safeCellText(value));
  const rows = matrix.filter((row) => row.some((value) => safeCellText(value) !== "")).map((row) => Object.fromEntries(
    headers.filter(Boolean).map((header, index) => [header, safeCellText(row[index])]),
  ));
  return { headers: headers.filter(Boolean), rows };
}

export function mapRowToEquipment(row, mapping) {
  const valueFor = (key) => row[mapping[key]] ?? "";
  const totalStock = toPositiveNumber(valueFor("totalStock"), 1);
  const availableStock = toPositiveNumber(valueFor("availableStock"), totalStock);
  const category = pickAllowed(valueFor("category"), categories, valueFor("category") || "Other");
  const condition = pickAllowed(valueFor("condition"), conditions, "Good");

  return {
    name: String(valueFor("name")).trim(),
    code: String(valueFor("code")).trim(),
    category,
    totalStock,
    availableStock: Math.min(availableStock, totalStock),
    condition,
    status: String(valueFor("status") || "Available").trim() || "Available",
    description: String(valueFor("description")).trim(),
    model: String(valueFor("model")).trim(),
    serialNumber: String(valueFor("serialNumber")).trim(),
    location: String(valueFor("location")).trim(),
    donationDate: formatDateValue(valueFor("donationDate")),
    donorName: String(valueFor("donorName")).trim(),
  };
}

export function createSampleCsv() {
  return [
    equipmentTemplateFields,
    ...sampleRows.map((row) => equipmentTemplateFields.map((field) => row[field] ?? "")),
  ].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}

export async function createSampleExcelBlob() {
  const data = [
    equipmentTemplateFields.map((value) => ({ value, type: String, fontWeight: "bold" })),
    ...sampleRows.map((row) => equipmentTemplateFields.map((field) => ({
      value: row[field] ?? "",
      type: typeof row[field] === "number" ? Number : String,
    }))),
  ];
  return writeExcelFile(data).toBlob();
}

export function normalizeKey(key) {
  return String(key).trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function toPositiveNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function pickAllowed(value, allowedValues, fallback) {
  const match = allowedValues.find((allowed) => allowed.toLowerCase() === String(value || "").trim().toLowerCase());
  return match || fallback;
}

function formatDateValue(value) {
  if (!value) return "";
  if (typeof value === "number") {
    const parsed = new Date(Math.round((value - 25569) * 86400 * 1000));
    return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

function parseCsvRows(text) {
  const matrix = [];
  let row = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        value += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(value);
      value = "";
    } else if (character === "\n") {
      row.push(value.replace(/\r$/, ""));
      matrix.push(row);
      row = [];
      value = "";
    } else {
      value += character;
    }
    if (matrix.length > MAX_IMPORT_ROWS + 1 || row.length > MAX_IMPORT_COLUMNS) {
      throw new Error(`Import files are limited to ${MAX_IMPORT_ROWS} rows and ${MAX_IMPORT_COLUMNS} columns.`);
    }
  }
  if (value || row.length) {
    row.push(value.replace(/\r$/, ""));
    matrix.push(row);
  }
  const headers = (matrix.shift() || []).map((header) => String(header).trim()).slice(0, MAX_IMPORT_COLUMNS);
  const rows = matrix.filter((values) => values.some((entry) => entry !== "")).map((values) => Object.fromEntries(
    headers.filter(Boolean).map((header, index) => [header, String(values[index] ?? "")]),
  ));
  return { headers: headers.filter(Boolean), rows };
}

function safeCellText(value) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if (Object.prototype.hasOwnProperty.call(value, "result")) return safeCellText(value.result);
    if (Array.isArray(value.richText)) return value.richText.map((part) => part.text || "").join("").slice(0, 2_000);
    if (typeof value.text === "string") return value.text.slice(0, 2_000);
    return "";
  }
  return String(value).slice(0, 2_000);
}

function escapeCsvCell(value) {
  const textValue = String(value ?? "");
  const formulaSafeValue = /^[=+\-@]/.test(textValue) ? `'${textValue}` : textValue;
  return /[",\r\n]/.test(formulaSafeValue) ? `"${formulaSafeValue.replace(/"/g, '""')}"` : formulaSafeValue;
}
