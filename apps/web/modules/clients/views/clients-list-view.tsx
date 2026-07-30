"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { Avatar } from "@calcom/ui/components/avatar";
import { Button } from "@calcom/ui/components/button";
import { EmptyScreen } from "@calcom/ui/components/empty-screen";
import { Icon } from "@calcom/ui/components/icon";
import { SkeletonText } from "@calcom/ui/components/skeleton";
import { Table } from "@calcom/ui/components/table";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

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

export function ClientsList() {
  const { t } = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<string>("lastBooking");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    trpc.viewer.clients.list.useInfiniteQuery(
      {
        search: search || undefined,
        sort: { key: sortKey as any, dir: sortDir },
        take: 20,
      },
      {
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      }
    );

  const clients = useMemo(() => {
    if (!data) return [];
    return data.pages.flatMap((page) => page.clients);
  }, [data]);

  const totalCount = data?.pages[0]?.totalCount ?? 0;

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sortKey !== column) return <span className="ml-1 text-subtle opacity-30">{"\u2195"}</span>;
    return <span className="ml-1 text-emphasis">{sortDir === "asc" ? "\u2191" : "\u2193"}</span>;
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-cal font-semibold text-emphasis text-xl tracking-wide">{t("clients")}</h1>
        <p className="text-default text-sm">{t("clients_description")}</p>
      </div>

      <div className="mb-4 flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Icon name="search" className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-subtle" />
          <input
            type="text"
            placeholder={t("search_clients_placeholder")}
            className="h-9 w-full rounded-md border border-default py-2 pr-8 pl-10 text-emphasis text-sm placeholder:text-subtle focus:border-emphasis focus:ring-0"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              className="absolute top-1/2 right-2 -translate-y-1/2 text-subtle hover:text-emphasis"
              onClick={() => setSearch("")}>
              <Icon name="x" className="h-4 w-4" />
            </button>
          )}
        </div>
        <Button color="secondary" StartIcon="filter">
          {t("filter")}
        </Button>
        <span className="ml-auto text-sm text-subtle">
          {totalCount} {totalCount === 1 ? t("client") : t("clients").toLowerCase()}
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-subtle">
        <div className="overflow-x-auto">
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.ColumnTitle>
                  <button onClick={() => handleSort("name")} className="flex items-center">
                    {t("client")}
                    <SortIcon column="name" />
                  </button>
                </Table.ColumnTitle>
                <Table.ColumnTitle>
                  <button onClick={() => handleSort("totalBookings")} className="flex items-center">
                    {t("total_bookings")}
                    <SortIcon column="totalBookings" />
                  </button>
                </Table.ColumnTitle>
                <Table.ColumnTitle>
                  <button onClick={() => handleSort("totalSpent")} className="flex items-center">
                    {t("total_spent")}
                    <SortIcon column="totalSpent" />
                  </button>
                </Table.ColumnTitle>
                <Table.ColumnTitle>
                  <button onClick={() => handleSort("lastBooking")} className="flex items-center">
                    {t("last_booking")}
                    <SortIcon column="lastBooking" />
                  </button>
                </Table.ColumnTitle>
                <Table.ColumnTitle>
                  <button onClick={() => handleSort("firstBooking")} className="flex items-center">
                    {t("first_booking")}
                    <SortIcon column="firstBooking" />
                  </button>
                </Table.ColumnTitle>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Table.Row key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <Table.Cell key={j}>
                        <SkeletonText className="h-4 w-20" />
                      </Table.Cell>
                    ))}
                  </Table.Row>
                ))
              ) : clients.length === 0 ? (
                <Table.Row>
                  <td colSpan={5} className="p-0">
                    <EmptyScreen
                      headline={t("no_clients_yet")}
                      description={t("no_clients_yet_description")}
                      Icon="users"
                    />
                  </td>
                </Table.Row>
              ) : (
                clients.map((client) => (
                  <Table.Row key={client.email}>
                    <Table.Cell>
                      <button
                        onClick={() => router.push(`/bookings/clients/${encodeURIComponent(client.email)}`)}
                        className="flex items-center gap-3">
                        <Avatar
                          alt={client.name ?? client.email}
                          title={client.name ?? client.email}
                          size="sm"
                          className="bg-subtle"
                          imageSrc={undefined}
                        />
                        <div className="flex flex-col items-start">
                          <span className="font-medium text-emphasis text-sm">
                            {client.name ?? client.email}
                          </span>
                          {client.name && <span className="text-subtle text-xs">{client.email}</span>}
                        </div>
                      </button>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="font-medium text-default">{client.totalBookings}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="font-medium text-default">{formatCurrency(client.totalSpent)}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-subtle">{formatDate(client.lastBooking)}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-subtle">{formatDate(client.firstBooking)}</span>
                    </Table.Cell>
                  </Table.Row>
                ))
              )}
            </Table.Body>
          </Table>
        </div>

        {hasNextPage && (
          <div className="flex justify-center border-subtle border-t p-3">
            <Button color="secondary" loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
              {t("load_more")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
