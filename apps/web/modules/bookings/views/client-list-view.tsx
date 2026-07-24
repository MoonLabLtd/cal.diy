"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Alert } from "@calcom/ui/components/alert";
import { Button } from "@calcom/ui/components/button";
import { DataTable } from "@calcom/ui/components/data-table";
import { Skeleton } from "@calcom/ui/components/skeleton";
import { TextField } from "@calcom/ui/components/form";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";

type ClientListItem = {
  email: string;
  name: string;
  totalBookings: number;
  totalSpent: number;
  currency: string | null;
  firstBookingDate: Date | null;
  lastBookingDate: Date | null;
};

interface ClientListViewProps {
  userId: number;
}

export default function ClientListView({ userId }: ClientListViewProps) {
  const { t } = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState("");

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } =
    trpc.viewer.clients.list.useInfiniteQuery(
      {
        limit: 50,
        search: search || undefined,
      },
      {
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      }
    );

  const clients = useMemo(() => {
    return data?.pages.flatMap((page) => page.clients) ?? [];
  }, [data]);

  const columns: ColumnDef<ClientListItem>[] = useMemo(
    () => [
      {
        accessorKey: "name",
        header: t("name"),
        cell: ({ row }) => (
          <Link
            href={`/bookings/clients/${encodeURIComponent(row.original.email)}`}
            className="font-medium text-blue-600 hover:text-blue-800">
            {row.getValue("name")}
          </Link>
        ),
      },
      {
        accessorKey: "email",
        header: t("email"),
        cell: ({ row }) => <span className="text-gray-600">{row.getValue("email")}</span>,
      },
      {
        accessorKey: "totalBookings",
        header: t("total_bookings"),
        cell: ({ row }) => (
          <span className="font-medium">{row.getValue("totalBookings")}</span>
        ),
      },
      {
        accessorKey: "totalSpent",
        header: t("total_spent"),
        cell: ({ row }) => {
          const amount = row.getValue("totalSpent") as number;
          const currency = row.original.currency;
          if (amount === 0) return <span className="text-gray-400">-</span>;
          const formatted = currency
            ? new Intl.NumberFormat("en-US", {
                style: "currency",
                currency,
              }).format(amount / 100)
            : `$${(amount / 100).toFixed(2)}`;
          return <span className="font-medium">{formatted}</span>;
        },
      },
      {
        accessorKey: "lastBookingDate",
        header: t("last_booking"),
        cell: ({ row }) => {
          const date = row.getValue("lastBookingDate") as Date | null;
          if (!date) return <span className="text-gray-400">-</span>;
          return <span>{dayjs(date).format("MMM D, YYYY")}</span>;
        },
      },
      {
        accessorKey: "firstBookingDate",
        header: t("first_booking"),
        cell: ({ row }) => {
          const date = row.getValue("firstBookingDate") as Date | null;
          if (!date) return <span className="text-gray-400">-</span>;
          return <span>{dayjs(date).format("MMM D, YYYY")}</span>;
        },
      },
    ],
    [t]
  );

  if (error) {
    return (
      <Alert severity="error" title={t("error_loading_clients")}>
        {error.message}
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <TextField
            type="search"
            placeholder={t("search_clients")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-sm"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">{search ? t("no_clients_found") : t("no_clients_yet")}</p>
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            data={clients}
            getRowId={(row) => row.email}
          />
          {hasNextPage && (
            <div className="flex justify-center pt-4">
              <Button
                onClick={() => fetchNextPage()}
                loading={isFetchingNextPage}
                color="secondary">
                {t("load_more")}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
