"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import {
  fetchPartnerProfile,
  patchPartnerProfileForm,
  patchPartnerProfileJson,
} from "@/lib/api";
import { resolveMediaUrl } from "@/lib/media";
import type { PartnerProfile } from "@/lib/types";

export default function BrandPage() {
  const { refreshPartnerProfile } = useAuth();
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [brandName, setBrandName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = await fetchPartnerProfile();
      setProfile(p);
      setBrandName(p.brand_name);
      setDescription(p.description ?? "");
      await refreshPartnerProfile();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load profile");
    } finally {
      setLoading(false);
    }
  }, [refreshPartnerProfile]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveJson(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const p = await patchPartnerProfileJson({
        brand_name: brandName,
        description,
      });
      setProfile(p);
      await refreshPartnerProfile();
      setMessage("Saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function onLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      if (brandName) fd.append("brand_name", brandName);
      if (description !== undefined) fd.append("description", description);
      const p = await patchPartnerProfileForm(fd);
      setProfile(p);
      await refreshPartnerProfile();
      setMessage("Logo updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setSaving(false);
      e.target.value = "";
    }
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">Loading profile…</p>;
  }

  const logoSrc = resolveMediaUrl(profile?.logo ?? null);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
        Brand profile
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">PATCH /api/partners/profile/</code> — the profile is created on first request (lazy).
      </p>

      {error && (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
      {message && (
        <p className="mt-4 text-sm text-emerald-700 dark:text-emerald-400">
          {message}
        </p>
      )}

      <form onSubmit={saveJson} className="mt-8 max-w-lg space-y-4">
        {profile && (
          <p className="text-xs text-zinc-500">Partner ID: {profile.id}</p>
        )}
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Brand name
          </label>
          <input
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-800"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Logo (multipart)
          </label>
          {logoSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt=""
              className="mt-2 h-20 w-auto max-w-full rounded-lg border border-zinc-200 object-contain dark:border-zinc-700"
            />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={onLogoChange}
            disabled={saving}
            className="mt-2 block text-sm text-zinc-600 dark:text-zinc-400"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save text"}
        </button>
      </form>
    </div>
  );
}
