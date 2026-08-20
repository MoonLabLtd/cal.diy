import type { PrismaClient } from "@calcom/prisma";
import { userMetadata } from "@calcom/prisma/zod-utils";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";

import type { TUpdateGlobalCalendarSettingsInputSchema } from "./updateGlobalCalendarSettings.schema";

type UpdateGlobalCalendarSettingsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
  input: TUpdateGlobalCalendarSettingsInputSchema;
};

export const updateGlobalCalendarSettingsHandler = async ({
  ctx: { user, prisma },
  input,
}: UpdateGlobalCalendarSettingsOptions): Promise<{ ignoreAllDayEvents: boolean }> => {
  const dbUser = await prisma.user.findUnique({
    where: {
      id: user.id,
    },
    select: {
      metadata: true,
    },
  });

  const currentMetadata = userMetadata.parse(dbUser?.metadata ?? {}) ?? {};

  await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      metadata: {
        ...currentMetadata,
        ignoreAllDayEvents: input.ignoreAllDayEvents,
      },
    },
  });

  return { ignoreAllDayEvents: input.ignoreAllDayEvents };
};
