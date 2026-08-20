import type { PrismaClient } from "@calcom/prisma";
import { userMetadata } from "@calcom/prisma/zod-utils";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";

import { TRPCError } from "@trpc/server";

type GetGlobalCalendarSettingsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
};

export const getGlobalCalendarSettingsHandler = async ({
  ctx: { user, prisma },
}: GetGlobalCalendarSettingsOptions): Promise<{ ignoreAllDayEvents: boolean }> => {
  const dbUser = await prisma.user.findUnique({
    where: {
      id: user.id,
    },
    select: {
      metadata: true,
    },
  });

  if (!dbUser) {
    throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
  }

  const metadata = userMetadata.parse(dbUser.metadata ?? {}) ?? {};

  return { ignoreAllDayEvents: metadata.ignoreAllDayEvents ?? false };
};
