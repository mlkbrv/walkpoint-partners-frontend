"use client";

import { useCallback, useRef, useState } from "react";
import { redeemCoupon } from "@/lib/api";

export default function RedeemPage() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const submit = useCallback(async (raw: string) => {
    const unique_code = raw.replace(/\s/g, "").toUpperCase();
    if (unique_code.length < 4) {
      setStatus("err");
      setMessage("Enter a valid code (12 characters per API spec).");
      return;
    }
    setSubmitting(true);
    setStatus("idle");
    setMessage(null);
    try {
      await redeemCoupon(unique_code);
      setStatus("ok");
      setMessage("Coupon redeemed successfully.");
      setCode("");
    } catch (e) {
      setStatus("err");
      setMessage(e instanceof Error ? e.message : "Redemption failed");
    } finally {
      setSubmitting(false);
    }
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submit(code);
  }

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!("BarcodeDetector" in window)) {
      setStatus("err");
      setMessage(
        "BarcodeDetector is not available in this browser. Enter the code manually or use Chrome/Edge.",
      );
      return;
    }
    try {
      const detector = new (window as unknown as {
        BarcodeDetector: new (o: { formats: string[] }) => {
          detect: (bmp: ImageBitmap) => Promise<{ rawValue?: string }[]>;
        };
      }).BarcodeDetector({ formats: ["qr_code"] });
      const bmp = await createImageBitmap(file);
      const codes = await detector.detect(bmp);
      bmp.close();
      const raw = codes[0]?.rawValue;
      if (!raw) {
        setStatus("err");
        setMessage("No QR code found in the image.");
        return;
      }
      setCode(raw);
      await submit(raw);
    } catch {
      setStatus("err");
      setMessage("Could not read QR from the photo.");
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
        Redeem by code
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">POST /api/market/redeem/</code> with body field{" "}
        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">unique_code</code> — the value from the customer’s QR (12 characters).
      </p>

      <form onSubmit={onSubmit} className="mt-8 max-w-md space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Coupon code
          </label>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="A1B2C3D4E5F6"
            autoComplete="off"
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm uppercase tracking-wide dark:border-zinc-600 dark:bg-zinc-800"
          />
        </div>
        {message && (
          <p
            className={
              status === "ok"
                ? "text-sm text-emerald-700 dark:text-emerald-400"
                : "text-sm text-red-600 dark:text-red-400"
            }
          >
            {message}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? "Submitting…" : "Redeem"}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-600"
          >
            Scan from photo (QR)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={onPickImage}
          />
        </div>
      </form>
      <p className="mt-6 max-w-md text-xs text-zinc-500">
        API responses: 200 — success; 404 — coupon not found; 403 — wrong brand;
        400 — already redeemed or expired.
      </p>
    </div>
  );
}
