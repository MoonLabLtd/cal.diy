"use client";

import type { ClientListSortBy } from "@calcom/features/bookings/services/client-aggregation";
import { formatPrice } from "@calcom/lib/currencyConversions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_PAGE_SIZE = 20;

type SortConfig = {
  sortBy: ClientListSortBy;
  sortDirection: "asc" | "desc";
};

const SORTABLE_COLUMNS: { key: ClientListSortBy; label: string }[] = [
  { key: "name", label: "name" },
  { key: "email", label: "email" },
  { key: "totalSpent", label: "total_spent" },
  { key: "lastBookingDate", label: "last_booking_date" },
];

const useDebouncedValue = <T,>(value: T, delay = 300): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debounced;
};

export default function ClientsView() {
  const { t, i18n } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialised = useRef(false);

  const [search, setSearch] = useState(searchParams?.get("search") ?? "");
  const [sort, setSort] = useState<SortConfig>({
    sortBy: (searchParams?.get("sortBy") as ClientListSortBy) || "lastBookingDate",
    sortDirection: (searchParams?.get("sortDirection") as "asc" | "desc") || "desc",
  });
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams?.get("page")) || 1));

  const debouncedSearch = useDebouncedValue(search);

  useEffect(() => {
    if (!initialised.current) {
      initialised.current = true;
      return;
    }
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (sort.sortBy !== "lastBookingDate") params.set("sortBy", sort.sortBy);
    if (sort.sortDirection !== "desc") params.set("sortDirection", sort.sortDirection);
    if (page !== 1) params.set("page", String(page));
    const qs = params.toString();
    router.replace(`/bookings/clients${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [debouncedSearch, sort, page, router]);

  const query = trpc.viewer.clients.list.useQuery({
    search: debouncedSearch || undefined,
    sortBy: sort.sortBy,
    sortDirection: sort.sortDirection,
    page,
    pageSize: DEFAULT_PAGE_SIZE,
  });

  const data = query.data;

  const updateSort = (key: ClientListSortBy) => {
    setPage(1);
    setSort((prev) => {
      if (prev.sortBy === key) {
        return { sortBy: key, sortDirection: prev.sortDirection === "asc" ? "desc" : "asc" };
      }
      return { sortBy: key, sortDirection: "asc" };
    });
  };

  const onSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const goToPage = (target: number) => {
    setPage(target);
  };

  const money = (amount: number, currency: string) => formatPrice(amount, currency, i18n.language);

  const showNoClients = !query.isLoading && !query.error && data && data.pagination.totalClients === 0;
  const showNoResults =
    !query.isLoading && !query.error && data && data.pagination.totalClients > 0 && data.clients.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-xs">
          <label className="sr-only" htmlFor="client-search">
            {t("search_by_name_or_email")}
          </label>
          <input
            id="client-search"
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("search_by_name_or_email")}
            className="border-default text-emphasis placeholder:text-muted block w-full rounded-md border px-3 py-2 text-sm focus:border-var(--accent)"
          />
        </div>
        <span className="text-subtle text-sm">
          {data && !showNoClients && !showNoResults
            ? t("showing_n_of_m_clients", {
                from: (data.pagination.page - 1) * data.pagination.pageSize + 1,
                to: Math.min(data.pagination.page * data.pagination.pageSize, data.pagination.totalClients),
                total: data.pagination.totalClients,
              })
            : ""}
        </span>
      </div>

      <div className="border-subtle overflow-hidden rounded-lg border">
        <div className="overflow-x-auto">
          <table className="border-collapse text-left text-sm">
            <thead className="border-subtle bg-subtle text-subtle">
              <tr>
                {SORTABLE_COLUMNS.slice(0, 2).map((col) => {
                  const isActive = sort.sortBy === col.key;
                  const ariaSort = isActive
                    ? sort.sortDirection === "asc"
                      ? "ascending"
                      : "descending"
                    : "none";
                  return (
                    <th key={col.key} aria-sort={ariaSort} className="px-4 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => updateSort(col.key)}
                        className="hover:text-emphasis inline-flex items-center gap-1">
                        {t(col.label)}
                        <span aria-hidden>
                          {isActive ? (sort.sortDirection === "asc" ? "\u2191" : "\u2193") : "\u2195"}
                        </span>
                      </button>
                    </th>
                  );
                })}
                <th className="px-4 py-3 font-medium">{t("total_bookings")}</th>
                {SORTABLE_COLUMNS.slice(2).map((col) => {
                  const isActive = sort.sortBy === col.key;
                  const ariaSort = isActive
                    ? sort.sortDirection === "asc"
                      ? "ascending"
                      : "descending"
                    : "none";
                  return (
                    <th key={col.key} aria-sort={ariaSort} className="px-4 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => updateSort(col.key)}
                        className="hover:text-emphasis inline-flex items-center gap-1">
                        {t(col.label)}
                        <span aria-hidden>
                          {isActive ? (sort.sortDirection === "asc" ? "\u2191" : "\u2193") : "\u2195"}
                        </span>
                      </button>
                    </th>
                  );
                })}
                <th className="px-4 py-3 font-medium">{t("first_booking_date")}</th>
              </tr>
            </thead>
            <tbody className="divide-subtle divide-y">
              {query.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3" colSpan={6}>
                      <div className="bg-subtle animate-pulse rounded h-4 w-full" />
                    </td>
                  </tr>
                ))}
              {data?.clients.map((client) => (
                <tr key={client.email} className="hover:bg-subtle">
                  <td className="px-4 py-3">
                    <a
                      href={`/bookings/clients/${encodeURIComponent(client.email)}`}
                      className="text-emphasis hover:text-default font-medium underline-offset-2 hover:underline">
                      <span title={client.name} className="inline-block max-w-[14rem] truncate align-bottom">
                        {client.name}
                      </span>
                    </a>
                  </td>
                  <td className="text-subtle px-4 py-3">
                    <span title={client.email} className="inline-block max-w-[16rem] truncate align-bottom">
                      {client.email}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono">{client.totalBookings}</td>
                  <td className="px-4 py-3 font-mono font-medium">
                    {money(client.totalSpent, client.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <span>{client.lastBookingDateDisplay}</span>
                  </td>
                  <td className="text-subtle px-4 py-3">{client.firstBookingDateDisplay}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data && !showNoClients && !showNoResults && (
          <div className="border-subtle flex items-center justify-between border-t px-4 py-3">
            <span className="text-subtle text-sm">
              {t("page_x_of_y", { page: data.pagination.page, total: data.pagination.totalPages })}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => goToPage(data.pagination.page - 1)}
                disabled={!data.pagination.hasPreviousPage}
                aria-label={t("previous_page")}
                className="border-default text-emphasis disabled:text-muted rounded-md border px-3 py-1 text-sm disabled:cursor-not-allowed">
                {"\u2039"}
              </button>
              <button
                type="button"
                onClick={() => goToPage(data.pagination.page + 1)}
                disabled={!data.pagination.hasNextPage}
                aria-label={t("next_page")}
                className="border-default text-emphasis disabled:text-muted rounded-md border px-3 py-1 text-sm disabled:cursor-not-allowed">
                {"\u203A"}
              </button>
            </div>
          </div>
        )}
      </div>

      {query.isError && !query.data && (
        <div className="border-subtle bg-subtle text-default rounded-md border p-6 text-center text-sm">
          <p>{t("clients_load_error")}</p>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="border-default text-emphasis mt-3 rounded-md border px-3 py-1 text-sm">
            {t("retry")}
          </button>
        </div>
      )}

      {showNoResults && (
        <div className="text-subtle rounded-md border border-dashed p-8 text-center text-sm">
          <p>{t("no_clients_match_search")}</p>
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="text-emphasis mt-2 underline underline-offset-2">
            {t("clear_search")}
          </button>
        </div>
      )}

      {showNoClients && (
        <div className="text-subtle rounded-md border border-dashed p-8 text-center text-sm">
          <p>{t("no_clients_yet")}</p>
        </div>
      )}
    </div>
  );
}
