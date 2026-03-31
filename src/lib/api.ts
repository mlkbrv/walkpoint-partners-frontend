import { API_URL } from "./config";
import type { ApiErrorBody, Paginated } from "./types";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
  updateAccessToken,
  updateRefreshTokenIfPresent,
} from "./tokens";

async function parseError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    if (typeof body.detail === "string") return body.detail;
    const first = Object.values(body)[0];
    if (Array.isArray(first) && typeof first[0] === "string")
      return first[0] as string;
    return res.statusText || "Request failed";
  } catch {
    return res.statusText || "Request failed";
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  const res = await fetch(`${API_URL}/api/users/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  if (!res.ok) {
    clearTokens();
    return false;
  }
  const data = (await res.json()) as { access: string; refresh?: string };
  updateAccessToken(data.access);
  updateRefreshTokenIfPresent(data.refresh);
  return true;
}

export async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export type ApiFetchOptions = RequestInit & { skipAuth?: boolean };

export async function apiFetch(
  path: string,
  options: ApiFetchOptions = {},
): Promise<Response> {
  const { skipAuth, ...init } = options;
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!skipAuth) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const url = path.startsWith("http") ? path : `${API_URL}${path}`;
  let res = await fetch(url, { ...init, headers });

  if (res.status === 401 && !skipAuth) {
    const ok = await refreshAccessToken();
    if (ok) {
      const t = getAccessToken();
      if (t) headers.set("Authorization", `Bearer ${t}`);
      res = await fetch(url, { ...init, headers });
    }
  }

  return res;
}

export async function apiJson<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const res = await apiFetch(path, options);
  if (!res.ok) throw new Error(await parseError(res));
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<{ access: string; refresh: string }> {
  const res = await fetch(`${API_URL}/api/users/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { access: string; refresh: string };
  setTokens(data.access, data.refresh);
  return data;
}

export async function fetchUserProfile(): Promise<
  import("./types").UserProfile
> {
  return apiJson("/api/users/profile/");
}

export async function fetchPartnerProfile(): Promise<
  import("./types").PartnerProfile
> {
  return apiJson("/api/partners/profile/");
}

export async function patchPartnerProfileJson(body: {
  brand_name?: string;
  description?: string;
}): Promise<import("./types").PartnerProfile> {
  return apiJson("/api/partners/profile/", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function patchPartnerProfileForm(
  form: FormData,
): Promise<import("./types").PartnerProfile> {
  const res = await apiFetch("/api/partners/profile/", {
    method: "PATCH",
    body: form,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function fetchStoriesPage(
  page: number,
): Promise<Paginated<import("./types").Story>> {
  const q = new URLSearchParams({ page: String(page) });
  return apiJson(`/api/partners/stories/?${q}`);
}

export async function createStory(body: {
  media_url: string;
  reward_amount: string;
  expires_at?: string | null;
}): Promise<import("./types").Story> {
  return apiJson("/api/partners/stories/create/", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function fetchMarketPage(
  page: number,
): Promise<Paginated<import("./types").CouponTemplate>> {
  const q = new URLSearchParams({ page: String(page) });
  return apiJson(`/api/market/?${q}`);
}

export async function createCouponTemplate(
  body: FormData | Record<string, unknown>,
): Promise<import("./types").CouponTemplate> {
  if (body instanceof FormData) {
    const res = await apiFetch("/api/market/templates/create/", {
      method: "POST",
      body,
    });
    if (!res.ok) throw new Error(await parseError(res));
    return res.json();
  }
  return apiJson("/api/market/templates/create/", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function redeemCoupon(unique_code: string): Promise<void> {
  await apiJson<{ detail?: string }>("/api/market/redeem/", {
    method: "POST",
    body: JSON.stringify({ unique_code }),
  });
}

/** Walks paginated `next` links until exhausted (guard against runaway). */
export async function fetchAllPaginated<T>(firstPath: string): Promise<T[]> {
  const all: T[] = [];
  let nextUrl: string | null = firstPath.startsWith("http")
    ? firstPath
    : `${API_URL}${firstPath}`;
  for (let i = 0; i < 50 && nextUrl; i++) {
    const res = await apiFetch(
      nextUrl.startsWith("http") ? nextUrl : `${API_URL}${nextUrl}`,
    );
    if (!res.ok) throw new Error(await parseError(res));
    const data = (await res.json()) as Paginated<T>;
    all.push(...data.results);
    nextUrl = data.next;
  }
  return all;
}
