import authedProcedure from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import { ZGetClientInputSchema } from "./get.schema";
import { ZListClientsInputSchema } from "./list.schema";

export const clientsRouter = router({
  list: authedProcedure.input(ZListClientsInputSchema).query(async ({ input, ctx }) => {
    const { listClientsHandler } = await import("./list.handler");
    return listClientsHandler({
      ctx,
      input,
    });
  }),
  get: authedProcedure.input(ZGetClientInputSchema).query(async ({ input, ctx }) => {
    const { getClientHandler } = await import("./get.handler");
    return getClientHandler({
      ctx,
      input,
    });
  }),
});
