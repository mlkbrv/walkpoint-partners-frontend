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
      setMessage("Введите код (12 символов по спецификации).");
      return;
    }
    setSubmitting(true);
    setStatus("idle");
    setMessage(null);
    try {
      await redeemCoupon(unique_code);
      setStatus("ok");
      setMessage("Купон успешно выкуплен.");
      setCode("");
    } catch (e) {
      setStatus("err");
      setMessage(e instanceof Error ? e.message : "Ошибка выкупа");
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
        "В этом браузере нет BarcodeDetector. Введите код вручную или откройте в Chrome/Edge.",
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
        setMessage("QR не найден на изображении.");
        return;
      }
      setCode(raw);
      await submit(raw);
    } catch {
      setStatus("err");
      setMessage("Не удалось прочитать QR с фото.");
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
        Выкуп по коду
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">POST /api/market/redeem/</code> с полем{" "}
        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">unique_code</code>. Код из QR пользователя (12 символов).
      </p>

      <form onSubmit={onSubmit} className="mt-8 max-w-md space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Код купона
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
            {submitting ? "Отправка…" : "Выкупить"}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-600"
          >
            Скан с фото (QR)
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
        Ответы API: 200 — успех; 404 — купон не найден; 403 — чужой бренд; 400 —
        уже выкуплен или истёк.
      </p>
    </div>
  );
}
