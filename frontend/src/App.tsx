import { useEffect, useMemo, useState } from "react";

import { API_BASE_URL, fetchJson } from "./lib/api";

type HealthResponse = {
  status: string;
  message: string;
};

type UploadMetadata = {
  filename: string;
  size_bytes: number;
  content_type: string;
  kind: "csv" | "excel";
  saved_path: string;
};

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(false);

  const [file, setFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<UploadMetadata | null>(null);

  const allowedExtensions = useMemo(() => new Set(["csv", "xls", "xlsx"]), []);
  const maxUploadBytes = 10 * 1024 * 1024;
  const clientValidationError = useMemo(() => {
    if (!file) return null;
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!allowedExtensions.has(ext)) {
      return "Only .csv, .xls, or .xlsx files are allowed.";
    }
    if (file.size > maxUploadBytes) {
      return `File is too large. Max allowed size is ${maxUploadBytes} bytes.`;
    }
    return null;
  }, [allowedExtensions, file, maxUploadBytes]);

  useEffect(() => {
    const fetchHealth = async () => {
      setHealthLoading(true);
      setHealthError(null);
      try {
        const data = await fetchJson<HealthResponse>("/health");
        setHealth(data);
      } catch (err) {
        setHealthError(
          err instanceof Error ? err.message : "Failed to fetch health status"
        );
      } finally {
        setHealthLoading(false);
      }
    };

    fetchHealth();
  }, []);

  const onUpload = async () => {
    if (!file) return;
    if (clientValidationError) {
      setUploadError(clientValidationError);
      return;
    }

    setUploadLoading(true);
    setUploadError(null);
    setUploadResult(null);

    const form = new FormData();
    form.append("file", file);

    try {
      const data = await fetchJson<UploadMetadata>("/upload", {
        method: "POST",
        body: form,
      });
      setUploadResult(data);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl space-y-4">
        <div className="px-6 py-8 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-lg shadow-slate-950/60">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight mb-2">
                Fullstack Scaffold
              </h1>
              <p className="text-sm text-slate-400">
                Upload a CSV/Excel file to FastAPI and show the returned
                metadata.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-400">{API_BASE_URL}</div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300">Backend health</span>
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
                  healthLoading
                    ? "bg-slate-800 text-slate-300"
                    : healthError
                    ? "bg-rose-500/10 text-rose-300 border border-rose-500/40"
                    : "bg-emerald-500/10 text-emerald-300 border border-emerald-500/40"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    healthLoading
                      ? "bg-amber-400 animate-pulse"
                      : healthError
                      ? "bg-rose-400"
                      : "bg-emerald-400"
                  }`}
                />
                {healthLoading
                  ? "Checking..."
                  : healthError
                  ? "Unhealthy"
                  : health?.status === "ok"
                  ? "Healthy"
                  : "Unknown"}
              </span>
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-slate-800 px-4 py-3 text-xs font-mono text-slate-300">
              {healthLoading && <p>GET /health …</p>}
              {!healthLoading && health && (
                <>
                  <p>{`GET /health -> 200 OK`}</p>
                  <p className="mt-1">{`status: ${health.status}`}</p>
                  <p>{`message: ${health.message}`}</p>
                </>
              )}
              {!healthLoading && healthError && (
                <>
                  <p>{`GET /health -> error`}</p>
                  <p className="mt-1 text-rose-300">{healthError}</p>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-7 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-lg shadow-slate-950/60">
          <h2 className="text-lg font-semibold tracking-tight">Upload</h2>
          <p className="text-sm text-slate-400 mt-1">
            Supported: <span className="font-mono">.csv</span>,{" "}
            <span className="font-mono">.xls</span>,{" "}
            <span className="font-mono">.xlsx</span> (max {maxUploadBytes} bytes)
          </p>

          <div className="mt-4 grid gap-3">
            <input
              type="file"
              accept=".csv,.xls,.xlsx"
              className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-800 file:px-4 file:py-2 file:text-slate-100 hover:file:bg-slate-700"
              onChange={(e) => {
                setUploadError(null);
                setUploadResult(null);
                setFile(e.target.files?.[0] ?? null);
              }}
            />

            {file && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-200">
                      {file.name}
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                      {file.type || "unknown"} · {file.size} bytes
                    </div>
                  </div>
                  <button
                    type="button"
                    className="text-xs text-slate-300 hover:text-slate-100"
                    onClick={() => setFile(null)}
                    disabled={uploadLoading}
                  >
                    Clear
                  </button>
                </div>
                {clientValidationError && (
                  <div className="mt-2 text-xs text-rose-300">
                    {clientValidationError}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onUpload}
                disabled={!file || !!clientValidationError || uploadLoading}
                className="inline-flex items-center justify-center rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-950 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white"
              >
                {uploadLoading ? "Uploading..." : "Upload"}
              </button>
              <div className="text-xs text-slate-400">
                Sends <span className="font-mono">POST /upload</span>
              </div>
            </div>

            {uploadError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                {uploadError}
              </div>
            )}

            {uploadResult && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                <div className="font-medium">Upload successful</div>
                <pre className="mt-2 overflow-auto text-xs font-mono text-slate-100">
                  {JSON.stringify(uploadResult, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;

