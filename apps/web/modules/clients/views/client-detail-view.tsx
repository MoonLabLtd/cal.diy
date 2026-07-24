"use client";

import { trpc } from "@calcom/trpc/react";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { Skeleton } from "@calcom/ui/components/skeleton";
import { Button } from "@calcom/ui/components/button";
import { ArrowLeft, Calendar, Clock, Mail, Phone, MapPin } from "@calcom/ui/components/icon";
import Link from "next/link";
import { formatDate, formatTime } from "@calcom/lib/date";
import { BookingStatus } from "@calcom/prisma/enums";

type ClientDetailViewProps = {
  email: string;
};

export function ClientDetailView({ email }: ClientDetailViewProps) {
  const { t, i18n } = useLocale();
  
  const { data: client, isLoading } = trpc.viewer.clients.get.useQuery({
    email,
    limit: 50,
  });

  const formatCurrency = (amount: number, currency: string | null) => {
    if (!currency) return `$${(amount / 100).toFixed(2)}`;
    return new Intl.NumberFormat(i18n.language, {
      style: "currency",
      currency,
    }).format(amount / 100);
  };

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case "ACCEPTED":
        return "bg-green-100 text-green-800";
      case "CANCELLED":
        return "bg-red-100 text-red-800";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "REJECTED":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="text-subtle py-12 text-center">
        <p>{t("client_not_found")}</p>
        <Link href="/bookings/clients">
          <Button variant="link" className="mt-4">
            {t("back_to_clients")}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="bg-muted flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold">
          {client.name?.[0]?.toUpperCase() || "?"}
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-semibold">{client.name || t("unknown")}</h2>
          <div className="text-subtle mt-1 flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1">
              <Mail className="h-4 w-4" />
              {client.email}
            </span>
            {client.phoneNumber && (
              <span className="flex items-center gap-1">
                <Phone className="h-4 w-4" />
                {client.phoneNumber}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border p-4">
          <div className="text-subtle text-sm">{t("total_bookings")}</div>
          <div className="mt-1 text-2xl font-semibold">{client.totalBookings}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-subtle text-sm">{t("total_spent")}</div>
          <div className="mt-1 text-2xl font-semibold">
            {formatCurrency(client.totalSpent, client.currency)}
          </div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-subtle text-sm">{t("first_booking")}</div>
          <div className="mt-1 text-lg font-medium">
            {client.firstBookingDate
              ? formatDate(client.firstBookingDate, i18n.language)
              : t("none")}
          </div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-subtle text-sm">{t("last_booking")}</div>
          <div className="mt-1 text-lg font-medium">
            {client.lastBookingDate
              ? formatDate(client.lastBookingDate, i18n.language)
              : t("none")}
          </div>
        </div>
      </div>

      {/* Bookings List */}
      <div className="rounded-md border">
        <div className="bg-default border-b px-4 py-3">
          <h3 className="font-medium">{t("booking_history")}</h3>
        </div>
        <div className="divide-y">
          {client.bookings.map((booking) => (
            <Link
              key={booking.id}
              href={`/booking/${booking.uid}`}
              className="hover:bg-muted flex items-center justify-between px-4 py-3 transition-colors">
              <div className="flex-1">
                <div className="font-medium">{booking.title}</div>
                <div className="text-subtle mt-1 flex items-center gap-3 text-sm">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(booking.startTime, i18n.language)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTime(booking.startTime, i18n.language, client.timeZone || undefined)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {booking.amount !== null && (
                  <span className="text-sm font-medium">
                    {formatCurrency(booking.amount, booking.currency)}
                  </span>
                )}
                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(
                    booking.status
                  )}`}>
                  {booking.status.toLowerCase()}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Load More */}
      {client.nextCursor && (
        <div className="text-center">
          <Button variant="outline">{t("load_more")}</Button>
        </div>
      )}
    </div>
  );
}
