"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Download, TriangleAlert, Upload } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import * as XLSX from "xlsx";
import {
  autoMapHeaders,
  createSampleCsv,
  createSampleExcelBlob,
  equipmentImportStorageKey,
  parseWorkbookRows,
} from "./bulkEquipmentImport";
import { LoadingButton, Modal } from "./ui";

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
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const { headers, rows } = parseWorkbookRows(workbook);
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
      await downloadFile(createSampleExcelBlob(), "pnwc-equipment-sample.xlsx", setDownloadMessage);
    } finally {
      setDownloading("");
    }
  }

  return (
    <Modal title="Bulk Add Equipment" eyebrow="Equipment module" onClose={onClose}>
      <div className="bulkImportPanel !grid !min-w-0 !gap-3 sm:!gap-4">
        <div className={`bulkUploadDrop !min-h-40 !rounded-2xl !p-4 sm:!min-h-[190px] sm:!p-6 ${status === "reading" ? "isWorking" : ""}`}>
          <Upload />
          <strong>{fileName || "Upload CSV or Excel file"}</strong>
          <p>After upload, continue to field mapping so each file column matches the equipment fields.</p>
          <input type="file" accept=".csv,.xls,.xlsx" onChange={(event) => parseFile(event.target.files?.[0])} />
        </div>

        <div className="bulkTemplateActions !grid !grid-cols-1 !gap-2 min-[380px]:!grid-cols-2">
          <LoadingButton type="button" className="secondaryButton !w-full" onClick={downloadSampleCsv} loading={downloading === "csv"} disabled={Boolean(downloading)}>
            <Download />
            <span>Sample CSV</span>
          </LoadingButton>
          <LoadingButton type="button" className="secondaryButton !w-full" onClick={downloadSampleExcel} loading={downloading === "excel"} disabled={Boolean(downloading)}>
            <Download />
            <span>Sample Excel</span>
          </LoadingButton>
        </div>

        <div className={`bulkImportStatus ${status}`}>
          {status === "idle" && <span>Upload a file or download a sample template.</span>}
          {status === "reading" && <span>Reading file...</span>}
          {status === "ready" && <span>{rowCount} rows ready. Continue to map fields.</span>}
          {status === "failed" && <><TriangleAlert /><span>File upload failed.</span></>}
        </div>

        {downloadMessage && <p className="formSuccess" role="status">{downloadMessage}</p>}

        {error && <p className="formError">{error}</p>}

        <button type="button" className="primaryButton !w-full" disabled={status !== "ready"} onClick={goToMapping}>
          <span>Next: Field Mapping</span>
          <ArrowRight />
        </button>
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
