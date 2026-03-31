"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";

const cards = [
  {
    href: "/brand",
    title: "Профиль бренда",
    text: "Название, описание и логотип для вашего бренда.",
  },
  {
    href: "/stories",
    title: "Сторис",
    text: "Рекламные истории и награды за просмотр.",
  },
  {
    href: "/coupons",
    title: "Шаблоны купонов",
    text: "Каталог и создание предложений в маркетплейсе.",
  },
  {
    href: "/redeem",
    title: "Выкуп купона",
    text: "Ввод или сканирование кода из QR пользователя.",
  },
];

export default function DashboardPage() {
  const { user, partnerProfile } = useAuth();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Дашборд
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Вы вошли как{" "}
        <span className="font-medium text-zinc-800 dark:text-zinc-200">
          {user?.email}
        </span>
        {partnerProfile && (
          <>
            {" "}
            · бренд:{" "}
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              {partnerProfile.brand_name}
            </span>
          </>
        )}
      </p>
      <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
        Сначала откройте раздел «Профиль бренда» и сохраните данные — так на
        бэкенде создаётся партнёрский профиль (lazy). Без этого часть операций
        может быть недоступна.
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
