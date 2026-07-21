import type { PrismaClient } from "@calcom/prisma/client";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TGetClientInputSchema } from "./get.schema";

type GetClientOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
  input: TGetClientInputSchema;
};

export const getClientHandler = async ({ ctx, input }: GetClientOptions) => {
  const { user } = ctx;
  const { email } = input;

  // Find the attendee by email and get all their bookings for this user
  const attendees = await ctx.prisma.attendee.findMany({
    where: {
      email: email,
      booking: {
        userId: user.id,
      },
    },
    select: {
      name: true,
      email: true,
      booking: {
        select: {
          id: true,
          uid: true,
          title: true,
          startTime: true,
          endTime: true,
          status: true,
          paid: true,
          eventTypeId: true,
          eventType: {
            select: {
              id: true,
              title: true,
              slug: true,
            },
          },
          payment: {
            where: {
              success: true,
            },
            select: {
              amount: true,
              currency: true,
            },
          },
        },
      },
    },
    orderBy: {
      booking: {
        startTime: "desc",
      },
    },
  });

  if (attendees.length === 0) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Client not found or no bookings for this client.",
    });
  }

  // Get client info from the first attendee
  const clientInfo = {
    name: attendees[0].name,
    email: attendees[0].email,
  };

  // Aggregate bookings
  const bookings = attendees
    .filter((a) => a.booking !== null)
    .map((a) => ({
      id: a.booking!.id,
      uid: a.booking!.uid,
      title: a.booking!.title,
      startTime: a.booking!.startTime.toISOString(),
      endTime: a.booking!.endTime.toISOString(),
      status: a.booking!.status,
      paid: a.booking!.paid,
      eventTypeId: a.booking!.eventTypeId,
      eventType: a.booking!.eventType
        ? {
            id: a.booking!.eventType.id,
            title: a.booking!.eventType.title,
            slug: a.booking!.eventType.slug,
          }
        : null,
      amountPaid: a.booking!.payment.reduce((sum, p) => sum + p.amount, 0),
      currency: a.booking!.payment[0]?.currency ?? null,
    }));

  // Calculate totals
  const totalBookings = bookings.length;
  const totalSpent = bookings.reduce((sum, b) => sum + b.amountPaid, 0);

  return {
    client: clientInfo,
    bookings,
    stats: {
      totalBookings,
      totalSpent,
    },
  };
};
