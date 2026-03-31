"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import {
  createCouponTemplate,
  fetchAllPaginated,
} from "@/lib/api";
import { resolveMediaUrl } from "@/lib/media";
import type { CouponTemplate } from "@/lib/types";

export default function CouponsPage() {
  const { partnerProfile } = useAuth();
  const partnerId = partnerProfile?.id;

  const [templates, setTemplates] = useState<CouponTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("10");
  const [quantity, setQuantity] = useState("100");
  const [expiryDate, setExpiryDate] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const all = await fetchAllPaginated<CouponTemplate>("/api/market/?page=1");
      setTemplates(all);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const mine = useMemo(() => {
    if (partnerId == null) return [];
    return templates.filter((t) => t.partner === partnerId);
  }, [templates, partnerId]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormOk(null);
    setCreating(true);
    try {
      if (imageFile) {
        const fd = new FormData();
        fd.append("title", title.trim());
        if (description) fd.append("description", description);
        fd.append("price", price.trim());
        fd.append("quantity", quantity.trim());
        if (expiryDate) fd.append("expiry_date", expiryDate);
        fd.append("image", imageFile);
        await createCouponTemplate(fd);
      } else {
        await createCouponTemplate({
          title: title.trim(),
          description,
          price: price.trim(),
          quantity: Number(quantity),
          ...(expiryDate ? { expiry_date: expiryDate } : {}),
        });
      }
      setFormOk("Шаблон создан.");
      setTitle("");
      setDescription("");
      setImageFile(null);
      await load();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Не удалось создать шаблон",
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
        Шаблоны купонов
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Каталог <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">GET /api/market/</code> — ниже отфильтровано по вашему partner id.
      </p>

      {!partnerId && (
        <p className="mt-4 text-sm text-amber-800 dark:text-amber-200">
          Сначала сохраните профиль бренда.
        </p>
      )}

      <section className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50/50 p-5 dark:border-zinc-800 dark:bg-zinc-950/50">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
          Новый шаблон
        </h2>
        <form onSubmit={onCreate} className="mt-4 max-w-lg space-y-3">
          <div>
            <label className="text-sm font-medium">title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
            />
          </div>
          <div>
            <label className="text-sm font-medium">description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">price (монеты)</label>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="text-sm font-medium">quantity</label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">expiry_date (YYYY-MM-DD)</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
            />
          </div>
          <div>
            <label className="text-sm font-medium">image (файл)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              className="mt-1 block text-sm"
            />
          </div>
          {formError && (
            <p className="text-sm text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}
          {formOk && (
            <p className="text-sm text-emerald-700 dark:text-emerald-400">
              {formOk}
            </p>
          )}
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {creating ? "Создание…" : "Создать шаблон"}
          </button>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
          Мои шаблоны ({mine.length})
        </h2>
        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Загрузка…</p>
        ) : error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : mine.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">Пока нет шаблонов.</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {mine.map((t) => {
              const img = resolveMediaUrl(t.image);
              return (
                <li
                  key={t.id}
                  className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {img && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img}
                      alt=""
                      className="h-32 w-full object-cover"
                    />
                  )}
                  <div className="p-3">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {t.title}
                    </p>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      {t.price} монет · остаток {t.quantity}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      доступен: {t.is_available ? "да" : "нет"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
