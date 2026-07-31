"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";
import { TextField } from "@calcom/ui/components/form";
import { SkeletonText } from "@calcom/ui/components/skeleton";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";

interface CurrencyBreakdown {
  currency: string;
  amount: number;
}

interface ClientListEntry {
  email: string;
  name: string;
  totalBookings: number;
  totalSpentCents: number;
  totalSpentPerCurrency: CurrencyBreakdown[];
  firstBookingDate: Date | null;
  lastBookingDate: Date | null;
}

function formatDate(date: Date | string | null, locale: string): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCurrency(cents: number, currency: string, locale: string): string {
  const divisor = currency === "usd" ? 1 : currency === "jpy" ? 1 : 100;
  const value = cents / divisor;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

function formatTotalSpent(entry: ClientListEntry, locale: string): string {
  if (entry.totalSpentPerCurrency.length === 0) return "$0.00";
  return entry.totalSpentPerCurrency
    .map((bc: CurrencyBreakdown) => formatCurrency(bc.amount, bc.currency, locale))
    .join(" + ");
}

export default function ClientsListView() {
  const { t, i18n } = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    trpc.viewer.clients.list.useInfiniteQuery(
      { limit: 50, search: search.trim() || undefined },
      {
        getNextPageParam: (lastPage: { nextCursor?: string }) => lastPage.nextCursor ?? undefined,
      }
    );

  const allClients = useMemo(
    () => data?.pages.flatMap((p: { clients: ClientListEntry[] }) => p.clients) ?? [],
    [data]
  );
  const totalCount = data?.pages[0]?.totalCount ?? 0;

  const handleSearchChange = useCallback((value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setSearch(value), 300);
  }, []);

  const handleRowClick = useCallback(
    (email: string) => {
      router.push(`/bookings/clients/${encodeURIComponent(email)}`);
    },
    [router]
  );

  const locale = i18n.language || "en";

  return (
    <div>
      <TextField
        type="search"
        placeholder={t("search_clients_placeholder") || "Search clients by name or email..."}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleSearchChange(e.target.value)}
        className="mb-4 max-w-sm"
      />

      <div className="bg-default border-subtle overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted text-muted text-left text-xs font-medium uppercase tracking-wider">
              <th className="px-4 py-3">{t("name")}</th>
              <th className="px-4 py-3">{t("email")}</th>
              <th className="px-4 py-3 text-right">{t("total_bookings")}</th>
              <th className="px-4 py-3 text-right">{t("total_spent")}</th>
              <th className="px-4 py-3">{t("last_booking")}</th>
              <th className="px-4 py-3">{t("first_booking")}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center">
                  <SkeletonText className="mx-auto h-4 w-3/4" />
                </td>
              </tr>
            )}
            {!isLoading && allClients.length === 0 && (
              <tr>
                <td colSpan={6} className="text-subtle px-4 py-12 text-center">
                  {search ? t("no_clients_match_search") : t("no_clients_found")}
                </td>
              </tr>
            )}
            {!isLoading &&
              allClients.map((client: ClientListEntry) => (
                <tr
                  key={client.email}
                  onClick={() => handleRowClick(client.email)}
                  className="hover:bg-subtle cursor-pointer"
                  tabIndex={0}
                  onKeyDown={(e: React.KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleRowClick(client.email);
                    }
                  }}>
                  <td className="text-emphasis px-4 py-3 font-medium">{client.name}</td>
                  <td className="text-muted px-4 py-3">{client.email}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{client.totalBookings}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium">
                    {formatTotalSpent(client, locale)}
                  </td>
                  <td className="text-muted px-4 py-3 tabular-nums">
                    {formatDate(client.lastBookingDate, locale)}
                  </td>
                  <td className="text-muted px-4 py-3 tabular-nums">
                    {formatDate(client.firstBookingDate, locale)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {hasNextPage && (
        <div className="mt-4 flex justify-center">
          <Button onClick={() => fetchNextPage()} loading={isFetchingNextPage} color="secondary">
            {t("load_more")}
          </Button>
        </div>
      )}

      {!isLoading && allClients.length > 0 && (
        <div className="text-subtle mt-2 text-center text-xs">
          {t("showing_clients_count", { count: allClients.length, total: totalCount })}
        </div>
      )}
    </div>
  );
}
