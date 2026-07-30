"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import classNames from "@calcom/ui/classNames";
import { Avatar } from "@calcom/ui/components/avatar";
import { EmptyScreen } from "@calcom/ui/components/empty-screen";
import { Icon } from "@calcom/ui/components/icon";
import { SkeletonText } from "@calcom/ui/components/skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";

function _getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatCurrency(amount: number) {
  if (amount === 0) return "\u2014";
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 0 })}`;
}

function formatDate(d: Date | string) {
  if (!d) return "\u2014";
  const date = new Date(d);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(d: Date | string) {
  const date = new Date(d);
  return {
    date: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    time: date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  };
}

const statusBadgeClass: Record<string, string> = {
  ACCEPTED: "bg-success text-success",
  CANCELLED: "bg-error text-error",
  PENDING: "bg-warning text-warning",
  REJECTED: "bg-error text-error",
  AWAITING_HOST: "bg-warning text-warning",
};

const statusLabel: Record<string, string> = {
  ACCEPTED: "confirmed",
  CANCELLED: "cancelled",
  PENDING: "pending",
  REJECTED: "rejected",
  AWAITING_HOST: "awaiting",
};

export function ClientDetail({ email }: { email: string }) {
  const { t } = useLocale();
  const router = useRouter();

  const { data: client, isLoading, error } = trpc.viewer.clients.get.useQuery({ email });

  if (isLoading) {
    return (
      <div>
        <div className="mb-8 flex items-center gap-5">
          <SkeletonText className="h-14 w-14 rounded-full" />
          <div>
            <SkeletonText className="mb-2 h-6 w-48" />
            <SkeletonText className="h-4 w-36" />
          </div>
        </div>
        <div className="mb-8 grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-md border border-subtle p-4">
              <SkeletonText className="mb-2 h-3 w-20" />
              <SkeletonText className="h-6 w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !client) {
    return (
      <EmptyScreen
        headline={t("client_not_found")}
        description={t("client_not_found_description")}
        Icon="users"
        buttonText={t("back_to_clients")}
        buttonOnClick={() => router.push("/bookings/clients")}
      />
    );
  }

  return (
    <div>
      <button
        onClick={() => router.push("/bookings/clients")}
        className="mb-5 flex items-center gap-1.5 text-sm text-subtle hover:text-emphasis">
        <Icon name="arrow-left" className="h-4 w-4" />
        {t("back_to_clients")}
      </button>

      <div className="mb-8 flex items-start gap-5">
        <Avatar
          alt={client.name ?? client.email}
          title={client.name ?? client.email}
          size="lg"
          className="bg-subtle"
          imageSrc={undefined}
        />
        <div>
          <h2 className="font-cal font-semibold text-emphasis text-xl tracking-tight">
            {client.name ?? client.email}
          </h2>
          {client.name && <p className="text-sm text-subtle">{client.email}</p>}
        </div>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-md border border-subtle p-4">
          <div className="mb-1 font-medium text-subtle text-xs uppercase tracking-wide">
            {t("total_bookings")}
          </div>
          <div className="font-semibold text-2xl text-emphasis tabular-nums">{client.totalBookings}</div>
          <div className="text-subtle text-xs">{t("all_time")}</div>
        </div>
        <div className="rounded-md border border-subtle p-4">
          <div className="mb-1 font-medium text-subtle text-xs uppercase tracking-wide">
            {t("total_spent")}
          </div>
          <div className="font-semibold text-2xl text-emphasis tabular-nums">
            {formatCurrency(client.totalSpent)}
          </div>
          <div className="text-subtle text-xs">{t("across_all_bookings")}</div>
        </div>
        <div className="rounded-md border border-subtle p-4">
          <div className="mb-1 font-medium text-subtle text-xs uppercase tracking-wide">
            {t("first_booking")}
          </div>
          <div className="font-semibold text-emphasis text-lg">{formatDate(client.firstBooking)}</div>
        </div>
        <div className="rounded-md border border-subtle p-4">
          <div className="mb-1 font-medium text-subtle text-xs uppercase tracking-wide">
            {t("last_booking")}
          </div>
          <div className="font-semibold text-emphasis text-lg">{formatDate(client.lastBooking)}</div>
        </div>
      </div>

      <div className="mb-4">
        <h3 className="font-cal font-semibold text-base text-emphasis">{t("booking_history")}</h3>
      </div>

      <div className="overflow-hidden rounded-lg border border-subtle">
        <div className="flex items-center gap-4 border-subtle border-b bg-subtle px-4 py-2.5 font-medium text-gray-500 text-xs">
          <div className="w-32 shrink-0">{t("date")}</div>
          <div className="flex-1">{t("event_type")}</div>
          <div className="w-28 shrink-0">{t("status")}</div>
          <div className="w-24 shrink-0 text-right">{t("amount")}</div>
          <div className="w-28 shrink-0 text-right">{t("booking_uid")}</div>
        </div>

        {client.bookings.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-subtle">{t("no_bookings_for_client")}</p>
          </div>
        ) : (
          client.bookings.map((booking) => {
            const dt = formatDateTime(booking.startTime);
            const badgeClass = statusBadgeClass[booking.status] ?? "bg-subtle text-subtle";
            const label = statusLabel[booking.status] ?? booking.status.toLowerCase();
            return (
              <div
                key={booking.uid}
                className="flex items-center gap-4 border-subtle border-b px-4 py-3.5 transition-colors last:border-b-0 hover:bg-subtle">
                <div className="w-32 shrink-0">
                  <div className="font-medium text-emphasis text-sm tabular-nums">{dt.date}</div>
                  <div className="text-subtle text-xs">{dt.time}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-emphasis text-sm">{booking.eventTypeTitle}</div>
                </div>
                <div className="w-28 shrink-0">
                  <span
                    className={classNames(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium text-xs",
                      badgeClass
                    )}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {label.charAt(0).toUpperCase() + label.slice(1)}
                  </span>
                </div>
                <div className="w-24 shrink-0 text-right font-medium text-sm tabular-nums">
                  {booking.amount === 0 ? (
                    <span className="text-subtle">{"\u2014"}</span>
                  ) : (
                    <span className="text-emphasis">${booking.amount}</span>
                  )}
                </div>
                <div className="w-28 shrink-0 text-right">
                  <Link
                    href={`/booking/${booking.uid}`}
                    className="font-mono text-subtle text-xs transition-colors hover:text-emphasis hover:underline">
                    {booking.uid}
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
