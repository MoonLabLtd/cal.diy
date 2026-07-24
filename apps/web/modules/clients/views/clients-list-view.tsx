"use client";

import { useState } from "react";
import { useDebounce } from "usehooks-ts";
import { trpc } from "@calcom/trpc/react";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { DataTableWrapper } from "@calcom/web/modules/data-table/components/DataTableWrapper";
import { TextField } from "@calcom/ui/components/form";
import { Button } from "@calcom/ui/components/button";
import { Skeleton } from "@calcom/ui/components/skeleton";
import { ArrowRight, Search } from "@calcom/ui/components/icon";
import Link from "next/link";
import { formatDate } from "@calcom/lib/date";

type ClientRow = {
  email: string;
  name: string;
  totalBookings: number;
  totalSpent: number;
  currency: string | null;
  firstBookingDate: Date | null;
  lastBookingDate: Date | null;
};

export function ClientsListView() {
  const { t, i18n } = useLocale();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isFetching } = trpc.viewer.clients.list.useQuery({
    search: debouncedSearch || undefined,
    limit: 50,
  });

  const clients = data?.clients ?? [];
  const totalCount = data?.totalCount ?? 0;

  const formatCurrency = (amount: number, currency: string | null) => {
    if (!currency) return `$${(amount / 100).toFixed(2)}`;
    return new Intl.NumberFormat(i18n.language, {
      style: "currency",
      currency,
    }).format(amount / 100);
  };

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="text-subtle absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <TextField
            type="text"
            placeholder={t("search_clients")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="text-subtle text-sm">
        {t("clients_count", { count: totalCount })}
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <div className="bg-default border-b px-4 py-3">
          <div className="grid grid-cols-6 gap-4 text-sm font-medium">
            <div className="col-span-2">{t("name")}</div>
            <div className="col-span-1">{t("email")}</div>
            <div className="col-span-1 text-right">{t("total_bookings")}</div>
            <div className="col-span-1 text-right">{t("total_spent")}</div>
            <div className="col-span-1 text-right">{t("last_booking")}</div>
          </div>
        </div>

        {isLoading ? (
          <div className="divide-y">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="grid grid-cols-6 gap-4 px-4 py-3">
                <Skeleton className="col-span-2 h-5" />
                <Skeleton className="col-span-1 h-5" />
                <Skeleton className="col-span-1 h-5" />
                <Skeleton className="col-span-1 h-5" />
                <Skeleton className="col-span-1 h-5" />
              </div>
            ))}
          </div>
        ) : clients.length === 0 ? (
          <div className="text-subtle px-4 py-8 text-center">
            {search ? t("no_clients_found_search") : t("no_clients_yet")}
          </div>
        ) : (
          <div className="divide-y">
            {clients.map((client) => (
              <Link
                key={client.email}
                href={`/bookings/clients/${encodeURIComponent(client.email)}`}
                className="hover:bg-muted grid grid-cols-6 gap-4 px-4 py-3 transition-colors">
                <div className="col-span-2 font-medium">{client.name || t("unknown")}</div>
                <div className="text-subtle col-span-1 truncate">{client.email}</div>
                <div className="col-span-1 text-right">{client.totalBookings}</div>
                <div className="col-span-1 text-right">
                  {formatCurrency(client.totalSpent, client.currency)}
                </div>
                <div className="text-subtle col-span-1 text-right">
                  {client.lastBookingDate
                    ? formatDate(client.lastBookingDate, i18n.language)
                    : t("none")}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
