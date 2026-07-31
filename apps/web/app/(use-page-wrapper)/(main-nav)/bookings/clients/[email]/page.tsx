import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import type { PageProps } from "app/_types";
import { _generateMetadata, getTranslate } from "app/_utils";
import { ShellMainAppDir } from "app/(use-page-wrapper)/(main-nav)/ShellMainAppDir";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import ClientDetail from "~/bookings/views/clients-detail-view";

const paramsSchema = z.object({
  email: z.string().email(),
});

export const generateMetadata = async ({ params }: { params: Promise<{ email: string }> }) => {
  const parsed = paramsSchema.safeParse(await params);
  const clientName = parsed.success ? decodeURIComponent(parsed.data.email) : "Client";
  return await _generateMetadata(
    (t) => `${clientName} - ${t("clients")}`,
    (t) => t("clients_description"),
    undefined,
    undefined,
    `/bookings/clients/${encodeURIComponent(clientName)}`
  );
};

const Page = async ({ params }: PageProps) => {
  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) {
    redirect("/bookings/clients");
  }

  const t = await getTranslate();
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });

  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  const email = decodeURIComponent(parsed.data.email);

  return (
    <ShellMainAppDir backPath="/bookings/clients" heading={t("clients")}>
      <ClientDetail email={email} />
    </ShellMainAppDir>
  );
};

export default Page;
