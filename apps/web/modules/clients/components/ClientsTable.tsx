"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Avatar } from "@calcom/ui/components/avatar";
import { Button } from "@calcom/ui/components/button";
import { TextField } from "@calcom/ui/components/form";
import { Table, TableBody, TableCell, TableRow, TableHead, TableHeader } from "@calcom/ui/components/table";
import { useDebounce } from "@calcom/lib/hooks/useDebounce";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const FETCH_LIMIT = 25;

export function ClientsTable() {
  const { t } = useLocale();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState<string>("");
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const { data, isFetching } = trpc.viewer.clients.list.useQuery({
    limit: FETCH_LIMIT,
    searchTerm: debouncedSearchTerm || undefined,
  });

  const clients = data?.clients ?? [];
  const totalCount = data?.totalCount ?? 0;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatCurrency = (amount: number, currencies: string[]) => {
    if (amount === 0 || currencies.length === 0) return "-";
    const currency = currencies[0];
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount / 100);
  };

  return (
    <div className="flex flex-col gap-3">
      <TextField
        placeholder={t("search_by_name_or_email")}
        label={t("search")}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      <p className="text-subtle text-sm">
        {isFetching && clients.length === 0
          ? t("loading")
          : t("showing_x_of_y", { x: clients.length, y: totalCount })}
      </p>

      <div className="border-subtle rounded-md border overflow-auto" style={{ maxHeight: "calc(100vh - 30vh)" }}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("name")}</TableHead>
              <TableHead>{t("email")}</TableHead>
              <TableHead>{t("total_bookings")}</TableHead>
              <TableHead>{t("total_spent")}</TableHead>
              <TableHead>{t("last_booking_date")}</TableHead>
              <TableHead>{t("first_booking_date")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => (
              <TableRow
                key={client.email}
                className="cursor-pointer hover:bg-muted transition-colors"
                onClick={() => router.push(`/bookings/clients/${encodeURIComponent(client.email)}`)}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar
                      size="sm"
                      alt={client.name}
                      imageSrc={null}
                      fallback={client.name?.charAt(0)?.toUpperCase() || "?"}
                    />
                    <span className="font-medium">{client.name}</span>
                  </div>
                </TableCell>
                <TableCell>{client.email}</TableCell>
                <TableCell>{client.totalBookings}</TableCell>
                <TableCell>{formatCurrency(client.totalSpent, client.currencies)}</TableCell>
                <TableCell>{formatDate(client.lastBookingDate)}</TableCell>
                <TableCell>{formatDate(client.firstBookingDate)}</TableCell>
              </TableRow>
            ))}
            {clients.length === 0 && !isFetching && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  <p className="text-subtle">{t("no_clients_found")}</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
