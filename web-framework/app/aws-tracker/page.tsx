"use client";

import { useState, useCallback, useEffect } from "react";
import { Upload, FileText, X, Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppShell, AppShellUser } from "@/components/AppShell";

interface UploadResponse {
  success: boolean;
  message?: string;
  data?: {
    recordsProcessed: number;
    recordsFailed: number;
    uploadId: string;
    errors?: string[];
  };
  error?: string;
}

export default function AWSTrackerPage() {
  const router = useRouter();
  const [user, setUser] = useState<AppShellUser | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadResponse | null>(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/dashboard");
        if (res.ok) {
          const data = await res.json();
          if (!data.error) setUser(data);
        }
      } catch (err) {
        console.error("Failed to fetch user:", err);
      }
    };
    fetchUser();
  }, []);

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith(".csv")) {
        setFile(droppedFile);
        setUploadResult(null);
      } else {
        setUploadResult({
          success: false,
          error: "Select a .csv file exported from the AWS Customer Carbon Footprint Tool.",
        });
      }
    }
  }, []);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setUploadResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setUploadResult({
        success: false,
        error: "Choose a CSV file before uploading.",
      });
      return;
    }

    setUploading(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/aws-tracker", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setUploadResult({
          success: true,
          message: result.message,
          data: result.data,
        });

        setTimeout(() => {
          router.push("/dashboard");
        }, 2000);
      } else {
        setUploadResult({
          success: false,
          error:
            result.error ||
            "Could not process this CSV file. Check the column format against the sample template and try again.",
        });
      }
    } catch (error: unknown) {
      setUploadResult({
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Could not reach the server. Check your connection and try again.",
      });
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setUploadResult(null);
  };

  const downloadSample = () => {
    const sampleCSV = `usage_account_id,total_mbm_emissions_value,total_mbm_emissions_unit,total_lbm_emissions_value,total_lbm_emissions_unit,product_code,location,usage_month,model_version
123456789012,2.5,mtCO2e,3.1,mtCO2e,AmazonEC2,US East (N. Virginia),2024-01,v1.0
123456789012,1.8,mtCO2e,2.2,mtCO2e,AmazonS3,US West (Oregon),2024-01,v1.0
123456789012,0.9,mtCO2e,1.1,mtCO2e,AmazonRDS,EU (Frankfurt),2024-01,v1.0`;

    const blob = new Blob([sampleCSV], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aws_carbon_footprint_sample.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      user={user}
      onSignOut={handleSignOut}
      title="AWS Analyzer"
      description="Upload an AWS Customer Carbon Footprint CSV export to add infrastructure emissions to your dashboard."
      actions={
        <button
          type="button"
          onClick={downloadSample}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          <Download className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>Download sample CSV</span>
        </button>
      }
    >
      {/* Instructions */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">
          Export from AWS Billing
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
          <li>Sign in to the AWS Management Console.</li>
          <li>
            Open <span className="font-medium text-slate-900">Customer Carbon Footprint Tool</span> in
            AWS Billing.
          </li>
          <li>
            Select a date range and choose <span className="font-medium text-slate-900">Export to CSV</span>.
          </li>
          <li>Upload the exported file below.</li>
        </ol>
      </section>

      {/* Upload Panel */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">Upload CSV file</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Accepted format: .csv matching the AWS Customer Carbon Footprint export columns.
        </p>

        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative mt-4 rounded-md border border-dashed p-8 text-center ${
            dragActive ? "border-slate-900 bg-slate-100" : "border-slate-300 bg-slate-50"
          }`}
        >
          <input
            id="aws-csv-input"
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            disabled={uploading}
            aria-label="Choose AWS carbon footprint CSV file"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />

          {file ? (
            <div className="relative z-10 mx-auto flex max-w-md items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-left">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{file.name}</p>
                  <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(2)} KB</p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  clearFile();
                }}
                disabled={uploading}
                aria-label="Remove selected file"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Upload className="h-5 w-5 text-slate-500" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-900">
                {dragActive ? "Drop CSV file to attach" : "Drag and drop a CSV file here"}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">or click to browse from your computer</p>
            </div>
          )}
        </div>

        {file && (
          <div className="mt-4">
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              {uploading ? "Uploading and processing…" : "Upload and analyze"}
            </button>
          </div>
        )}

        {uploadResult && (
          <div
            role={uploadResult.success ? "status" : "alert"}
            className={`mt-4 rounded-md border p-4 text-sm ${
              uploadResult.success
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {uploadResult.success ? (
              <div className="space-y-1">
                <p className="font-medium">CSV uploaded</p>
                <p>{uploadResult.message}</p>
                {uploadResult.data && (
                  <p className="text-xs">
                    Processed {uploadResult.data.recordsProcessed} records
                    {uploadResult.data.recordsFailed > 0
                      ? ` (${uploadResult.data.recordsFailed} failed)`
                      : ""}
                    . Redirecting to dashboard…
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                <p className="font-medium">Upload failed</p>
                <p>{uploadResult.error}</p>
                {uploadResult.data?.errors && uploadResult.data.errors.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                    {uploadResult.data.errors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </AppShell>
  );
}
