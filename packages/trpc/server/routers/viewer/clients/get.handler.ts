import { getClientAggregationService } from "@calcom/features/bookings/services/client-aggregation";
import { TRPCError } from "@trpc/server";
import type { TrpcSessionUser } from "../../../types";
import type { TGetInputSchema } from "./get.schema";

type GetOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TGetInputSchema;
};

export const getHandler = async ({ ctx, input }: GetOptions) => {
  const service = getClientAggregationService(ctx.user);

  let result;
  try {
    result = await service.get(input.email);
  } catch (_error) {
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to fetch client" });
  }

  if (result.bookings.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Client not found" });
  }

  return result;
};
