import authedProcedure from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import { ZGetInputSchema } from "./get.schema";
import { ZListInputSchema } from "./list.schema";

export const clientsRouter = router({
  list: authedProcedure.input(ZListInputSchema).query(async ({ input, ctx }) => {
    const { getClientListHandler } = await import("./list.handler");
    return getClientListHandler({ ctx, input });
  }),
  get: authedProcedure.input(ZGetInputSchema).query(async ({ input, ctx }) => {
    const { getClientDetailHandler } = await import("./get.handler");
    return getClientDetailHandler({ ctx, input });
  }),
});
