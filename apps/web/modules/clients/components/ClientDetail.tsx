"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Avatar } from "@calcom/ui/components/avatar";
import { Badge } from "@calcom/ui/components/badge";
import { Button } from "@calcom/ui/components/button";
import { Table, TableBody, TableCell, TableRow, TableHead, TableHeader } from "@calcom/ui/components/table";
import { ArrowLeftIcon } from "@coss/ui/icons";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface ClientDetailProps {
  email: string;
}

export function ClientDetail({ email }: ClientDetailProps) {
  const { t } = useLocale();
  const router = useRouter();

  const { data, isLoading, error } = trpc.viewer.clients.get.useQuery({
    email: decodeURIComponent(email),
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatCurrency = (amount: number, currency: string | null) => {
    if (amount === 0 || !currency) return "-";
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount / 100);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "success" | "warning" | "error" | "default"> = {
      ACCEPTED: "success",
      CANCELLED: "error",
      REJECTED: "error",
      PENDING: "warning",
      AWAITING_HOST: "warning",
    };
    return (
      <Badge variant={variants[status] || "default"}>
        {status}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-subtle">{t("loading")}</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <p className="text-subtle">{t("client_not_found")}</p>
        <Button onClick={() => router.push("/bookings/clients")}>
          {t("back_to_clients")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Button variant="icon" color="minimal" onClick={() => router.push("/bookings/clients")}>
          <ArrowLeftIcon className="h-5 w-5" />
        </Button>
        <Avatar
          size="lg"
          alt={data.client.name}
          imageSrc={null}
          fallback={data.client.name?.charAt(0)?.toUpperCase() || "?"}
        />
        <div>
          <h1 className="text-2xl font-semibold">{data.client.name}</h1>
          <p className="text-subtle">{data.client.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="bg-default border-subtle rounded-md border p-4">
          <p className="text-subtle text-sm">{t("total_bookings")}</p>
          <p className="text-2xl font-semibold">{data.stats.totalBookings}</p>
        </div>
        <div className="bg-default border-subtle rounded-md border p-4">
          <p className="text-subtle text-sm">{t("total_spent")}</p>
          <p className="text-2xl font-semibold">
            {data.bookings[0]?.currency
              ? formatCurrency(data.stats.totalSpent, data.bookings[0].currency)
              : "-"}
          </p>
        </div>
      </div>

      <div className="border-subtle rounded-md border overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("date")}</TableHead>
              <TableHead>{t("event_type")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("amount")}</TableHead>
              <TableHead>{t("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.bookings.map((booking) => (
              <TableRow key={booking.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{formatDate(booking.startTime)}</p>
                    <p className="text-subtle text-sm">
                      {new Date(booking.startTime).toLocaleTimeString(undefined, {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  {booking.eventType ? (
                    <span>{booking.eventType.title}</span>
                  ) : (
                    <span className="text-subtle">{booking.title}</span>
                  )}
                </TableCell>
                <TableCell>{getStatusBadge(booking.status)}</TableCell>
                <TableCell>{formatCurrency(booking.amountPaid, booking.currency)}</TableCell>
                <TableCell>
                  <Link
                    href={`/booking/${booking.uid}`}
                    className="text-emphasis hover:text-default text-sm font-medium underline">
                    {t("view_booking")}
                  </Link>
                </TableCell>
              </TableRow>
            ))}
            {data.bookings.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8">
                  <p className="text-subtle">{t("no_bookings_found")}</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
