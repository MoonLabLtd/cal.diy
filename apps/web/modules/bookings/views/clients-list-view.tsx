"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Input } from "@calcom/ui/components/form";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableNew,
  TableRow,
} from "@calcom/ui/components/table";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

function formatCurrency(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatDate(iso: Date): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ClientList() {
  const { t } = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, error } = trpc.viewer.clients.list.useQuery({
    search: debouncedSearch || undefined,
    limit: 100,
  });

  const handleRowClick = useCallback(
    (email: string) => {
      router.push(`/bookings/clients/${encodeURIComponent(email)}`);
    },
    [router]
  );

  return (
    <div>
      <div className="mb-4">
        <Input
          type="search"
          placeholder={t("search_clients_placeholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-80"
        />
      </div>

      {error && <div className="text-error mb-4 text-sm">{t("error_loading_clients")}</div>}

      <div className="border-subtle overflow-x-auto rounded-lg border">
        <TableNew>
          <TableHeader>
            <TableRow>
              <TableHead>{t("name")}</TableHead>
              <TableHead>{t("email")}</TableHead>
              <TableHead className="text-right">{t("total_bookings")}</TableHead>
              <TableHead className="text-right">{t("total_spent")}</TableHead>
              <TableHead>{t("last_booking")}</TableHead>
              <TableHead>{t("first_booking")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted text-center">
                  {t("loading")}
                </TableCell>
              </TableRow>
            )}
            {!isLoading && data?.clients.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted text-center">
                  {debouncedSearch ? t("no_clients_match_search") : t("no_clients_found")}
                </TableCell>
              </TableRow>
            )}
            {data?.clients.map((client) => (
              <TableRow
                key={client.email}
                className="cursor-pointer"
                onClick={() => handleRowClick(client.email)}
                tabIndex={0}
                onKeyDown={(e: React.KeyboardEvent) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleRowClick(client.email);
                  }
                }}>
                <TableCell className="font-medium">{client.name}</TableCell>
                <TableCell className="text-muted">{client.email}</TableCell>
                <TableCell className="text-right tabular-nums">{client.totalBookings}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrency(client.totalSpent)}</TableCell>
                <TableCell className="text-muted tabular-nums">
                  {formatDate(client.lastBookingDate)}
                </TableCell>
                <TableCell className="text-muted tabular-nums">
                  {formatDate(client.firstBookingDate)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </TableNew>
      </div>
    </div>
  );
}
