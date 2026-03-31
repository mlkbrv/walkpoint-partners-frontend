"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import {
  createStory,
  fetchAllPaginated,
} from "@/lib/api";
import type { Story } from "@/lib/types";

export default function StoriesPage() {
  const { partnerProfile } = useAuth();
  const partnerId = partnerProfile?.id;

  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mediaUrl, setMediaUrl] = useState("");
  const [rewardAmount, setRewardAmount] = useState("3.00");
  const [expiresAt, setExpiresAt] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);

  const loadStories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const all = await fetchAllPaginated<Story>("/api/partners/stories/?page=1");
      setStories(all);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStories();
  }, [loadStories]);

  const mine = useMemo(() => {
    if (partnerId == null) return [];
    return stories.filter((s) => s.partner === partnerId);
  }, [stories, partnerId]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormOk(null);
    setCreating(true);
    try {
      await createStory({
        media_url: mediaUrl.trim(),
        reward_amount: rewardAmount.trim(),
        expires_at: expiresAt.trim() || null,
      });
      setFormOk("Сторис создан.");
      setMediaUrl("");
      setExpiresAt("");
      await loadStories();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Не удалось создать сторис",
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
        Сторис
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Список общий; ниже показаны только записи с{" "}
        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">
          partner === {partnerId ?? "…"}
        </code>
        . Убедитесь, что профиль бренда уже создан.
      </p>

      {!partnerId && (
        <p className="mt-4 text-sm text-amber-800 dark:text-amber-200">
          Загрузите партнёрский профиль (раздел «Профиль бренда»), чтобы
          увидеть фильтр.
        </p>
      )}

      <section className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50/50 p-5 dark:border-zinc-800 dark:bg-zinc-950/50">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
          Создать сторис
        </h2>
        <form onSubmit={onCreate} className="mt-4 max-w-lg space-y-3">
          <div>
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              media_url
            </label>
            <input
              required
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://…"
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              reward_amount
            </label>
            <input
              value={rewardAmount}
              onChange={(e) => setRewardAmount(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              expires_at (ISO, опционально)
            </label>
            <input
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              placeholder="2026-03-01T00:00:00Z"
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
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
            {creating ? "Создание…" : "Создать"}
          </button>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
          Мои сторис ({mine.length})
        </h2>
        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Загрузка…</p>
        ) : error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : mine.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">Пока нет записей.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {mine.map((s) => (
              <li
                key={s.id}
                className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  #{s.id} · награда {s.reward_amount}
                </p>
                <p className="mt-1 truncate text-xs text-zinc-500">
                  {s.media_url}
                </p>
                <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                  активна: {s.is_active ? "да" : "нет"} · истекает:{" "}
                  {s.expires_at ?? "—"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
