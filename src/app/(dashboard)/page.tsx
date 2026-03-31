"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";

const cards = [
  {
    href: "/brand",
    title: "Brand profile",
    text: "Brand name, description, and logo.",
  },
  {
    href: "/stories",
    title: "Stories",
    text: "Promotional stories and view rewards.",
  },
  {
    href: "/coupons",
    title: "Coupon templates",
    text: "Browse and create marketplace offers.",
  },
  {
    href: "/redeem",
    title: "Redeem coupon",
    text: "Enter or scan the code from a customer’s QR.",
  },
];

export default function DashboardPage() {
  const { user, partnerProfile } = useAuth();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Dashboard
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Signed in as{" "}
        <span className="font-medium text-zinc-800 dark:text-zinc-200">
          {user?.email}
        </span>
        {partnerProfile && (
          <>
            {" "}
            · brand:{" "}
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              {partnerProfile.brand_name}
            </span>
          </>
        )}
      </p>
      <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
        Open <strong>Brand profile</strong> first and save your details — that
        creates your partner profile on the backend (lazy). Some actions may
        fail until you do.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              className="block rounded-xl border border-zinc-200 bg-zinc-50/80 p-5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/20"
            >
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                {c.title}
              </h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                {c.text}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
