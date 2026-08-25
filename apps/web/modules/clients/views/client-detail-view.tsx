"use client";

import { formatPrice } from "@calcom/lib/currencyConversions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { BookingStatus } from "@calcom/prisma/enums";
import { trpc } from "@calcom/trpc/react";
import Link from "next/link";

const STATUS_STYLES: Record<string, string> = {
  CANCELLED: "bg-subtle text-red-600",
  REJECTED: "bg-subtle text-red-600",
  PENDING: "bg-subtle text-yellow-600",
  AWAITING_HOST: "bg-subtle text-blue-600",
  ACCEPTED: "bg-subtle text-green-600",
};

export default function ClientDetailView({ email }: { email: string }) {
  const { t, i18n } = useLocale();
  const query = trpc.viewer.clients.get.useQuery({ email });

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-subtle animate-pulse h-20 w-full rounded-md" />
        <div className="bg-subtle animate-pulse h-64 w-full rounded-md" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="border-subtle bg-subtle text-default rounded-md border p-6 text-center text-sm">
        <p>{t("client_load_error")}</p>
        <button
          type="button"
          onClick={() => query.refetch()}
          className="border-default text-emphasis mt-3 rounded-md border px-3 py-1 text-sm">
          {t("retry")}
        </button>
      </div>
    );
  }

  if (!query.data) {
    return null;
  }

  const { client, bookings } = query.data;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/bookings/clients"
        className="text-subtle hover:text-emphasis inline-flex items-center gap-1 text-sm">
        {"\u2039"} {t("back_to_clients")}
      </Link>

      <div className="border-subtle rounded-lg border p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-emphasis font-cal text-xl font-semibold">{client.name}</h2>
            <p className="text-subtle text-sm">{client.email}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-subtle text-xs font-medium uppercase">{t("total_bookings")}</dt>
            <dd className="text-emphasis font-mono text-lg font-semibold">{client.totalBookings}</dd>
          </div>
          <div>
            <dt className="text-subtle text-xs font-medium uppercase">{t("total_spent")}</dt>
            <dd className="text-emphasis font-mono text-lg font-semibold">
              {formatPrice(client.totalSpent, client.currency, i18n.language)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="border-subtle overflow-hidden rounded-lg border">
        <div className="border-subtle text-emphasis border-b px-4 py-3 font-medium">
          {t("booking_history")}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-subtle bg-subtle text-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">{t("date")}</th>
                <th className="px-4 py-3 font-medium">{t("time")}</th>
                <th className="px-4 py-3 font-medium">{t("service")}</th>
                <th className="px-4 py-3 font-medium">{t("status")}</th>
                <th className="px-4 py-3 font-medium">{t("payment")}</th>
                <th className="px-4 py-3 font-medium">{t("link")}</th>
              </tr>
            </thead>
            <tbody className="divide-subtle divide-y">
              {bookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-subtle">
                  <td className="px-4 py-3">{booking.dateDisplay}</td>
                  <td className="text-subtle px-4 py-3">{booking.time}</td>
                  <td className="text-emphasis max-w-[16rem] px-4 py-3">
                    <span
                      className="inline-block max-w-full truncate align-bottom"
                      title={booking.serviceName}>
                      {booking.serviceName}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_STYLES[booking.status as BookingStatus] ?? "bg-subtle"
                      }`}>
                      {booking.status}
                    </span>
                  </td>
                  <td className="text-subtle px-4 py-3 font-mono">
                    {booking.paymentAmount > 0
                      ? formatPrice(booking.paymentAmount, booking.currency, i18n.language)
                      : formatPrice(0, booking.currency, i18n.language)}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={booking.bookingUrl}
                      className="text-emphasis hover:text-default underline-offset-2 hover:underline">
                      {t("view_booking")}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
