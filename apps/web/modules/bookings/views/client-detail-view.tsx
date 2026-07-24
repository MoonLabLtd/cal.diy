"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Alert } from "@calcom/ui/components/alert";
import { Badge } from "@calcom/ui/components/badge";
import { Button } from "@calcom/ui/components/button";
import { DataTable } from "@calcom/ui/components/data-table";
import { Skeleton } from "@calcom/ui/components/skeleton";
import dayjs from "dayjs";
import Link from "next/link";
import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";

type ClientBooking = {
  id: number;
  uid: string;
  title: string;
  startTime: Date;
  endTime: Date;
  status: string;
  amount: number | null;
  currency: string | null;
  eventTypeId: number | null;
  eventTypeName: string | null;
};

interface ClientDetailViewProps {
  userId: number;
  clientEmail: string;
}

export default function ClientDetailView({ userId, clientEmail }: ClientDetailViewProps) {
  const { t } = useLocale();

  const { data: client, isLoading, error } = trpc.viewer.clients.get.useQuery({
    email: clientEmail,
    limit: 100,
  });

  const columns: ColumnDef<ClientBooking>[] = useMemo(
    () => [
      {
        accessorKey: "title",
        header: t("booking"),
        cell: ({ row }) => (
          <Link
            href={`/booking/${row.original.uid}`}
            className="font-medium text-blue-600 hover:text-blue-800">
            {row.getValue("title")}
          </Link>
        ),
      },
      {
        accessorKey: "startTime",
        header: t("date"),
        cell: ({ row }) => {
          const date = row.getValue("startTime") as Date;
          return <span>{dayjs(date).format("MMM D, YYYY")}</span>;
        },
      },
      {
        accessorKey: "startTime",
        header: t("time"),
        cell: ({ row }) => {
          const start = row.getValue("startTime") as Date;
          const end = row.original.endTime;
          return (
            <span>
              {dayjs(start).format("h:mm A")} - {dayjs(end).format("h:mm A")}
            </span>
          );
        },
        id: "time",
      },
      {
        accessorKey: "status",
        header: t("status"),
        cell: ({ row }) => {
          const status = row.getValue("status") as string;
          const statusColors: Record<string, string> = {
            ACCEPTED: "green",
            PENDING: "yellow",
            CANCELLED: "red",
            REJECTED: "red",
          };
          return (
            <Badge variant={statusColors[status] || "gray"}>
              {status}
            </Badge>
          );
        },
      },
      {
        accessorKey: "amount",
        header: t("amount"),
        cell: ({ row }) => {
          const amount = row.getValue("amount") as number | null;
          if (!amount) return <span className="text-gray-400">-</span>;
          const currency = row.original.currency;
          const formatted = currency
            ? new Intl.NumberFormat("en-US", {
                style: "currency",
                currency,
              }).format(amount / 100)
            : `$${(amount / 100).toFixed(2)}`;
          return <span className="font-medium">{formatted}</span>;
        },
      },
    ],
    [t]
  );

  if (error) {
    return (
      <Alert severity="error" title={t("error_loading_client")}>
        {error.message}
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!client) {
    return (
      <Alert severity="warning" title={t("client_not_found")}>
        {t("client_not_found_description")}
      </Alert>
    );
  }

  const totalSpentFormatted = client.currency
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: client.currency,
      }).format(client.totalSpent / 100)
    : `$${(client.totalSpent / 100).toFixed(2)}`;

  return (
    <div className="space-y-6">
      {/* Client Info Card */}
      <div className="bg-white rounded-lg border p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-gray-500">{t("name")}</p>
            <p className="font-medium text-lg">{client.name}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">{t("email")}</p>
            <p className="font-medium text-lg">{client.email}</p>
          </div>
          {client.phoneNumber && (
            <div>
              <p className="text-sm text-gray-500">{t("phone")}</p>
              <p className="font-medium text-lg">{client.phoneNumber}</p>
            </div>
          )}
          {client.timeZone && (
            <div>
              <p className="text-sm text-gray-500">{t("timezone")}</p>
              <p className="font-medium text-lg">{client.timeZone}</p>
            </div>
          )}
          <div>
            <p className="text-sm text-gray-500">{t("total_bookings")}</p>
            <p className="font-medium text-lg">{client.totalBookings}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">{t("total_spent")}</p>
            <p className="font-medium text-lg">{totalSpentFormatted}</p>
          </div>
          {client.firstBookingDate && (
            <div>
              <p className="text-sm text-gray-500">{t("first_booking")}</p>
              <p className="font-medium text-lg">{dayjs(client.firstBookingDate).format("MMM D, YYYY")}</p>
            </div>
          )}
          {client.lastBookingDate && (
            <div>
              <p className="text-sm text-gray-500">{t("last_booking")}</p>
              <p className="font-medium text-lg">{dayjs(client.lastBookingDate).format("MMM D, YYYY")}</p>
            </div>
          )}
        </div>
      </div>

      {/* Bookings Table */}
      <div>
        <h2 className="text-xl font-semibold mb-4">{t("booking_history")}</h2>
        {client.bookings.length === 0 ? (
          <p className="text-gray-500 text-center py-8">{t("no_bookings_found")}</p>
        ) : (
          <DataTable
            columns={columns}
            data={client.bookings}
            getRowId={(row) => row.id.toString()}
          />
        )}
      </div>
    </div>
  );
}
