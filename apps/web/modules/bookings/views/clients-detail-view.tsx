"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { SkeletonText } from "@calcom/ui/components/skeleton";
import Link from "next/link";
import { useParams } from "next/navigation";

function formatDate(date: Date | string | null, locale: string): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(date: Date | string, locale: string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const dateStr = d.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeStr = d.toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${dateStr}, ${timeStr}`;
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

const STATUS_BADGE_VARIANTS: Record<string, string> = {
  ACCEPTED: "green",
  CANCELLED: "red",
  REJECTED: "red",
  PENDING: "orange",
  AWAITING_HOST: "blue",
};

const STATUS_LABELS: Record<string, string> = {
  ACCEPTED: "completed",
  CANCELLED: "cancelled",
  REJECTED: "cancelled",
  PENDING: "upcoming",
  AWAITING_HOST: "upcoming",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

const AVATAR_COLORS = [
  "#6366f1",
  "#0891b2",
  "#d946ef",
  "#059669",
  "#ea580c",
  "#4f46e5",
  "#be185d",
  "#0d9488",
  "#7c3aed",
  "#b45309",
];

function hashColor(email: string): string {
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = email.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function ClientDetailView() {
  const { t, i18n } = useLocale();
  const params = useParams<{ email: string }>();
  const email = params?.email ? decodeURIComponent(params.email) : "";

  const { data, isLoading, error } = trpc.viewer.clients.get.useQuery({ email }, { enabled: !!email });

  const locale = i18n.language || "en";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonText className="h-8 w-48" />
        <SkeletonText className="h-24 w-full" />
        <SkeletonText className="h-64 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="text-subtle py-12 text-center">{t("client_not_found") || "Client not found."}</div>
    );
  }

  const avatarColor = hashColor(data.email);

  const totalSpentText =
    data.totalSpentPerCurrency.length > 0
      ? data.totalSpentPerCurrency
          .map((bc: { currency: string; amount: number }) => formatCurrency(bc.amount, bc.currency, locale))
          .join(" + ") || "$0.00"
      : "$0.00";

  return (
    <div>
      <div className="bg-default border-subtle mb-6 rounded-lg border p-6">
        <div className="mb-6 flex items-start gap-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-semibold text-white"
            style={{ backgroundColor: avatarColor }}>
            {getInitials(data.name)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-emphasis text-lg font-semibold">{data.name}</h2>
            <p className="text-muted text-sm">{data.email}</p>
          </div>
        </div>

        <div className="bg-subtle border-subtle grid grid-cols-2 gap-px overflow-hidden rounded-lg border sm:grid-cols-4">
          <div className="bg-default px-4 py-3">
            <p className="text-muted text-xs font-medium uppercase tracking-wider">{t("total_bookings")}</p>
            <p className="text-emphasis mt-1 text-xl font-semibold tabular-nums">{data.totalBookings}</p>
          </div>
          <div className="bg-default px-4 py-3">
            <p className="text-muted text-xs font-medium uppercase tracking-wider">{t("total_spent")}</p>
            <p className="text-emphasis mt-1 text-xl font-semibold tabular-nums">{totalSpentText}</p>
          </div>
          <div className="bg-default px-4 py-3">
            <p className="text-muted text-xs font-medium uppercase tracking-wider">{t("first_booking")}</p>
            <p className="text-emphasis mt-1 text-base font-semibold tabular-nums">
              {formatDate(data.firstBookingDate, locale)}
            </p>
          </div>
          <div className="bg-default px-4 py-3">
            <p className="text-muted text-xs font-medium uppercase tracking-wider">{t("last_booking")}</p>
            <p className="text-emphasis mt-1 text-base font-semibold tabular-nums">
              {formatDate(data.lastBookingDate, locale)}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-default border-subtle overflow-hidden rounded-lg border">
        <div className="border-subtle flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-emphasis text-sm font-semibold">{t("booking_history")}</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted text-muted text-left text-xs font-medium uppercase tracking-wider">
              <th className="px-4 py-3">{t("date")}</th>
              <th className="px-4 py-3">{t("event_type")}</th>
              <th className="px-4 py-3">{t("status")}</th>
              <th className="px-4 py-3 text-right">{t("amount")}</th>
              <th className="px-4 py-3">{t("booking_uid")}</th>
            </tr>
          </thead>
          <tbody>
            {data.bookings.length === 0 && (
              <tr>
                <td colSpan={5} className="text-subtle px-4 py-12 text-center">
                  {t("no_bookings_for_client")}
                </td>
              </tr>
            )}
            {data.bookings.map(
              (booking: {
                id: number;
                uid: string;
                startTime: Date;
                eventTypeTitle: string | null;
                status: string;
                amountCents: number | null;
                currency: string | null;
              }) => {
                const statusKey = booking.status;
                const badgeVariant = STATUS_BADGE_VARIANTS[statusKey] || "default";
                const statusLabelKey = STATUS_LABELS[statusKey] || booking.status.toLowerCase();
                return (
                  <tr key={booking.id} className="hover:bg-subtle">
                    <td className="text-muted px-4 py-3 tabular-nums whitespace-nowrap">
                      {formatDateTime(booking.startTime, locale)}
                    </td>
                    <td className="text-emphasis px-4 py-3 font-medium">{booking.eventTypeTitle || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="text-default inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
                        {t(statusLabelKey) || statusLabelKey}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium whitespace-nowrap">
                      {booking.amountCents !== null && booking.currency
                        ? formatCurrency(booking.amountCents, booking.currency, locale)
                        : "$0.00"}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/booking/${booking.uid}`}
                        className="text-blue-600 hover:text-blue-800 font-mono text-xs hover:underline">
                        {booking.uid}
                      </Link>
                    </td>
                  </tr>
                );
              }
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
