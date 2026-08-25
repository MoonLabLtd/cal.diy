import { getClientAggregationService } from "@calcom/features/bookings/services/client-aggregation";
import { TRPCError } from "@trpc/server";
import type { TrpcSessionUser } from "../../../types";
import type { TListInputSchema } from "./list.schema";

type ListOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TListInputSchema;
};

export const listHandler = async ({ ctx, input }: ListOptions) => {
  const service = getClientAggregationService(ctx.user);

  try {
    return await service.list(input);
  } catch (_error) {
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to fetch clients" });
  }
};
