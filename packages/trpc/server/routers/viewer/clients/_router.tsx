import authedProcedure from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import { ZGetInputSchema } from "./get.schema";
import { ZListInputSchema } from "./list.schema";

export const clientsRouter = router({
  list: authedProcedure.input(ZListInputSchema).query(async ({ input, ctx }) => {
    const { listHandler } = await import("./list.handler");
    return listHandler({
      ctx,
      input,
    });
  }),

  get: authedProcedure.input(ZGetInputSchema).query(async ({ input, ctx }) => {
    const { getHandler } = await import("./get.handler");
    return getHandler({
      ctx,
      input,
    });
  }),
});
