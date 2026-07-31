import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { prisma } from "@calcom/prisma";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import type { PageProps } from "app/_types";
import { _generateMetadata, getTranslate } from "app/_utils";
import { ShellMainAppDir } from "app/(use-page-wrapper)/(main-nav)/ShellMainAppDir";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import ClientDetailView from "~/bookings/views/clients-detail-view";

export const generateMetadata = async ({ params }: { params: Promise<{ email: string }> }) => {
  const email = decodeURIComponent((await params).email);
  return await _generateMetadata(
    (t) => `${t("client")}: ${email}`,
    (t) => t("client_booking_history")
  );
};

const Page = async () => {
  const t = await getTranslate();
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });

  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  return (
    <ShellMainAppDir
      heading={t("client_details")}
      subtitle={t("client_booking_history")}
      backPath="/bookings/clients">
      <ClientDetailView />
    </ShellMainAppDir>
  );
};

export default Page;
