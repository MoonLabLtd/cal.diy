"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Badge } from "@calcom/ui/components/badge";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableNew,
  TableRow,
} from "@calcom/ui/components/table";
import { useRouter } from "next/navigation";

type ClientDetailProps = {
  email: string;
};

function formatCurrency(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function getStatusBadgeVariant(status: string): "success" | "gray" | "error" | "blue" {
  switch (status) {
    case "ACCEPTED":
      return "success";
    case "PENDING":
      return "blue";
    case "CANCELLED":
    case "REJECTED":
      return "error";
    default:
      return "gray";
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "ACCEPTED":
      return "completed";
    case "CANCELLED":
    case "REJECTED":
      return "cancelled";
    case "PENDING":
      return "upcoming";
    default:
      return status;
  }
}

export default function ClientDetail({ email }: ClientDetailProps) {
  const { t } = useLocale();
  const router = useRouter();

  const { data, isLoading, error } = trpc.viewer.clients.get.useQuery({
    email,
  });

  if (isLoading) {
    return <div className="text-muted text-center">{t("loading")}</div>;
  }

  if (error || !data) {
    return <div className="text-error text-center">{t("error_loading_client")}</div>;
  }

  const { client, bookings } = data;

  const initials = client.name
    .split(" ")
    .map((w: string) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const colors = ["#6366f1", "#0891b2", "#d946ef", "#059669", "#ea580c", "#4f46e5", "#be185d", "#0d9488"];
  const colorIndex = client.email.length % colors.length;
  const avatarColor = colors[colorIndex];

  return (
    <div>
      <div className="border-subtle mb-5 rounded-lg border p-6">
        <div className="mb-5 flex items-start gap-4">
          <div
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-base font-semibold text-white"
            style={{ background: avatarColor }}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-emphasis text-lg font-semibold">{client.name}</div>
            <div className="text-muted text-sm">{client.email}</div>
          </div>
        </div>

        <div className="border-subtle grid grid-cols-4 gap-px overflow-hidden rounded-lg border">
          <div className="bg-default p-4">
            <div className="text-muted mb-1 text-xs font-medium uppercase tracking-wide">
              {t("total_bookings")}
            </div>
            <div className="text-emphasis text-2xl font-semibold tabular-nums">{client.totalBookings}</div>
          </div>
          <div className="bg-default p-4">
            <div className="text-muted mb-1 text-xs font-medium uppercase tracking-wide">
              {t("total_spent")}
            </div>
            <div className="text-emphasis text-2xl font-semibold tabular-nums">
              {formatCurrency(client.totalSpent)}
            </div>
          </div>
          <div className="bg-default p-4">
            <div className="text-muted mb-1 text-xs font-medium uppercase tracking-wide">
              {t("first_booking")}
            </div>
            <div className="text-emphasis text-base font-semibold">
              {new Date(client.firstBookingDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </div>
          </div>
          <div className="bg-default p-4">
            <div className="text-muted mb-1 text-xs font-medium uppercase tracking-wide">
              {t("last_booking")}
            </div>
            <div className="text-emphasis text-base font-semibold">
              {new Date(client.lastBookingDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="border-subtle overflow-hidden rounded-lg border">
        <div className="border-subtle flex items-center justify-between border-b px-4 py-3">
          <span className="text-emphasis text-sm font-semibold">{t("booking_history")}</span>
        </div>
        <TableNew>
          <TableHeader>
            <TableRow>
              <TableHead>{t("date")}</TableHead>
              <TableHead>{t("event_type")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead className="text-right">{t("amount")}</TableHead>
              <TableHead>{t("booking_uid")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted text-center">
                  {t("no_bookings_found")}
                </TableCell>
              </TableRow>
            )}
            {bookings.map((booking) => {
              const statusLabel = getStatusLabel(booking.status);
              return (
                <TableRow key={booking.id}>
                  <TableCell className="text-muted tabular-nums">
                    {new Date(booking.date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </TableCell>
                  <TableCell className="font-medium">{booking.title}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(booking.status)}>
                      {statusLabel.charAt(0).toUpperCase() + statusLabel.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(booking.amount)}</TableCell>
                  <TableCell>
                    <button
                      className="text-info hover:text-info-emphasis font-mono text-xs underline underline-offset-2"
                      onClick={() => router.push(`/booking/${booking.uid}`)}
                      title={t("view_booking")}>
                      {booking.uid}
                    </button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </TableNew>
      </div>
    </div>
  );
}
