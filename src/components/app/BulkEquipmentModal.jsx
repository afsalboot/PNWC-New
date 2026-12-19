"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Download, FileCheck2, Upload } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import {
  autoMapHeaders,
  createSampleCsv,
  createSampleExcelBlob,
  equipmentImportStorageKey,
  parseSpreadsheetFile,
} from "./bulkEquipmentImport";
import { FormAlert, LoadingButton, Modal, ModalFooter } from "./ui";

export function BulkEquipmentModal({ onClose }) {
  const router = useRouter();
  const [fileName, setFileName] = useState("");
  const [rowCount, setRowCount] = useState(0);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [downloadMessage, setDownloadMessage] = useState("");
  const [downloading, setDownloading] = useState("");

  async function parseFile(file) {
    if (!file) return;
    setFileName(file.name);
    setRowCount(0);
    setError("");
    setStatus("reading");

    try {
      const { headers, rows } = await parseSpreadsheetFile(file);
      if (!rows.length) {
        throw new Error("No equipment rows found in this file.");
      }
      sessionStorage.setItem(equipmentImportStorageKey, JSON.stringify({
        fileName: file.name,
        headers,
        rows,
        mapping: autoMapHeaders(headers),
      }));
      setRowCount(rows.length);
      setStatus("ready");
    } catch (parseError) {
      setStatus("failed");
      setError(parseError.message || "Unable to read this file.");
    }
  }

  function goToMapping() {
    onClose();
    router.push("/equipment/import");
  }

  async function downloadSampleCsv() {
    setDownloading("csv");
    try {
      await downloadFile(new Blob([createSampleCsv()], { type: "text/csv;charset=utf-8" }), "pnwc-equipment-sample.csv", setDownloadMessage);
    } finally {
      setDownloading("");
    }
  }

  async function downloadSampleExcel() {
    setDownloading("excel");
    try {
      await downloadFile(await createSampleExcelBlob(), "pnwc-equipment-sample.xlsx", setDownloadMessage);
    } finally {
      setDownloading("");
    }
  }

  return (
    <Modal title="Bulk add equipment" subtitle="Import many items at once from a spreadsheet." size="md" onClose={onClose}>
      <div className="grid min-w-0 gap-4">
        <ol className="m-0 grid list-none gap-2 p-0 text-sm text-muted sm:grid-cols-3">
          {["Download a sample", "Upload CSV or Excel", "Map the columns"].map((step, index) => (
            <li key={step} className="flex items-center gap-2"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{index + 1}</span>{step}</li>
          ))}
        </ol>

        <label className={`relative grid min-h-44 cursor-pointer place-items-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${status === "ready" ? "border-brand-300 bg-brand-50" : status === "failed" ? "border-rose-300 bg-rose-50" : "border-line-strong bg-subtle hover:border-brand-300 hover:bg-brand-50/50"}`}>
          <span className="grid justify-items-center gap-2">
            <span className="grid size-12 place-items-center rounded-2xl bg-surface text-brand-700 shadow-card">
              {status === "reading" ? <span className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent" /> : status === "ready" ? <FileCheck2 className="size-5" /> : <Upload className="size-5" />}
            </span>
            <strong className="max-w-full truncate text-sm font-semibold text-ink">{fileName || "Choose a CSV or Excel file"}</strong>
            <span className="text-xs text-muted">
              {status === "idle" && "Tap to browse · .csv or .xlsx"}
              {status === "reading" && "Reading file…"}
              {status === "ready" && `${rowCount} ${rowCount === 1 ? "row" : "rows"} ready to map`}
              {status === "failed" && "Could not read this file. Try another one."}
            </span>
          </span>
          <input className="absolute inset-0 cursor-pointer opacity-0" type="file" accept=".csv,.xlsx" onChange={(event) => parseFile(event.target.files?.[0])} />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <LoadingButton type="button" variant="secondary" onClick={downloadSampleCsv} loading={downloading === "csv"} disabled={Boolean(downloading)}>
            <Download />
            <span>Sample CSV</span>
          </LoadingButton>
          <LoadingButton type="button" variant="secondary" onClick={downloadSampleExcel} loading={downloading === "excel"} disabled={Boolean(downloading)}>
            <Download />
            <span>Sample Excel</span>
          </LoadingButton>
        </div>

        {downloadMessage && <FormAlert tone="success">{downloadMessage}</FormAlert>}
        {error && <FormAlert>{error}</FormAlert>}

        <ModalFooter>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" disabled={status !== "ready"} onClick={goToMapping}>
            <span>Continue to mapping</span>
            <ArrowRight />
          </button>
        </ModalFooter>
      </div>
    </Modal>
  );
}

async function downloadFile(blob, fileName, setMessage) {
  setMessage("");

  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.writeFile({
        path: `PNWC/${fileName}`,
        data: await blobToBase64(blob),
        directory: Directory.Documents,
        recursive: true,
      });
      setMessage(`Saved ${fileName} in Documents/PNWC.`);
    } catch (error) {
      setMessage(`Could not save ${fileName}. Please try again.`);
    }
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setMessage(`${fileName} downloaded.`);
}

async function blobToBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const chunkSize = 0x8000;
  let binary = "";

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }

  return btoa(binary);
}
