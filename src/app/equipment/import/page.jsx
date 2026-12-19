"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileInput, ListChecks, TriangleAlert, Upload } from "lucide-react";
import { api } from "@/components/app/constants";
import {
  equipmentImportFields,
  equipmentImportStorageKey,
  mapRowToEquipment,
} from "@/components/app/bulkEquipmentImport";
import { AppLayout, EmptyState, Field, FormAlert, LoadingButton, SectionHeader } from "@/components/app/ui";

export default function EquipmentImportPage() {
  const [storedImportData] = useState(() => readStoredImportData());
  const [importData] = useState(storedImportData);
  const [mapping, setMapping] = useState(storedImportData?.mapping || {});
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const mappedRows = useMemo(() => {
    if (!importData?.rows?.length) return [];
    return importData.rows.map((row) => mapRowToEquipment(row, mapping));
  }, [importData, mapping]);
  const validRows = mappedRows.filter((row) => row.name);
  const successCount = results.filter((result) => result.ok).length;
  const failedCount = results.filter((result) => !result.ok).length;

  function updateMapping(field, value) {
    setMapping((current) => ({ ...current, [field]: value }));
  }

  async function importEquipment() {
    setResults([]);
    setMessage("");
    setStatus("importing");

    const importResults = [];
    for (const row of validRows) {
      try {
        await api("/api/equipment", {
          method: "POST",
          body: JSON.stringify(row),
        });
        importResults.push({ ok: true, name: row.name });
      } catch (error) {
        importResults.push({ ok: false, name: row.name || "Unnamed equipment", message: error.message || "Import failed" });
      }
      setResults([...importResults]);
    }

    const failed = importResults.filter((result) => !result.ok).length;
    setStatus(failed ? "failed" : "success");
    setMessage(failed ? `${importResults.length - failed} imported, ${failed} failed.` : `${importResults.length} equipment items imported.`);
    if (!failed) {
      sessionStorage.removeItem(equipmentImportStorageKey);
    }
  }

  return (
    <AppLayout
      activeView="Equipment"
      title="Import equipment"
      description="Match each column in your file to an equipment field, then import."
      loading={false}
      message={message}
      actions={<Link className="btn btn-secondary" href="/equipment"><ArrowLeft /><span>Back to equipment</span></Link>}
    >
      {!importData ? (
        <EmptyState icon={FileInput} title="No file to map" message="Upload a CSV or Excel file from the Equipment page first." action={<Link className="btn btn-primary" href="/equipment?bulk=1"><Upload /><span>Upload a file</span></Link>} />
      ) : (
        <>
          <section className="card p-4 sm:p-6">
            <SectionHeader icon={FileInput} title="Field mapping" subtitle={`${importData.fileName} · ${importData.rows.length} rows detected`} className="mb-5" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {equipmentImportFields.map((field) => (
                <Field
                  key={field.key}
                  label={field.label}
                  value={mapping[field.key] || ""}
                  onChange={(value) => updateMapping(field.key, value)}
                  options={["", ...importData.headers]}
                  emptyLabel="Don't import"
                  required={field.required}
                />
              ))}
            </div>
          </section>

          <section className="card p-4 sm:p-6">
            <SectionHeader icon={ListChecks} title="Preview" subtitle={`${validRows.length} of ${mappedRows.length} rows are ready to import`} className="mb-4" />
            <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
              {mappedRows.slice(0, 8).map((row, index) => (
                <li key={`${row.code || row.name || "row"}-${index}`} className={`min-w-0 rounded-xl border px-3.5 py-3 ${row.name ? "border-line bg-subtle" : "border-rose-200 bg-rose-50"}`}>
                  <b className={`block truncate text-sm font-semibold ${row.name ? "text-ink" : "text-rose-800"}`}>{row.name || "Missing equipment name"}</b>
                  <span className="block truncate text-xs text-muted">{row.category || "Uncategorised"} · {row.totalStock} total · {row.availableStock} available</span>
                </li>
              ))}
            </ul>
            {mappedRows.length > 8 && <p className="mt-3 mb-0 text-xs text-muted">Showing the first 8 rows.</p>}
            <div className="mt-5 flex border-t border-line pt-4 sm:justify-end">
              <LoadingButton type="button" className="w-full sm:w-auto" disabled={!validRows.length} loading={status === "importing"} onClick={importEquipment}>
                <Upload /><span>Import {validRows.length} {validRows.length === 1 ? "item" : "items"}</span>
              </LoadingButton>
            </div>
          </section>

          {status !== "idle" && (
            <section className="card grid gap-3 p-4 sm:p-6">
              {status === "importing" && <FormAlert tone="warning">Importing equipment… {results.length} of {validRows.length} done.</FormAlert>}
              {status === "success" && <FormAlert tone="success">{successCount} equipment items imported successfully. <Link className="font-semibold text-brand-800" href="/equipment">View inventory</Link></FormAlert>}
              {status === "failed" && <FormAlert>{successCount} imported, {failedCount} failed.</FormAlert>}
              {failedCount > 0 && (
                <ul className="m-0 grid list-none gap-1.5 p-0">
                  {results.filter((result) => !result.ok).map((result, index) => (
                    <li key={`${result.name}-${index}`} className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-900"><TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span><b>{result.name}:</b> {result.message}</span></li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </AppLayout>
  );
}

function readStoredImportData() {
  if (typeof window === "undefined") return null;
  const stored = sessionStorage.getItem(equipmentImportStorageKey);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}
