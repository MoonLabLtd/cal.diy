import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { _generateMetadata } from "app/_utils";
import { ShellMainAppDir } from "app/(use-page-wrapper)/(main-nav)/ShellMainAppDir";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import ClientDetailView from "~/clients/views/client-detail-view";

export const generateMetadata = async ({ params }: { params: Promise<{ email: string }> }) =>
  await _generateMetadata(
    (t) => t("clients"),
    (t) => t("client_details"),
    undefined,
    undefined,
    `/bookings/clients/${encodeURIComponent((await params).email)}`
  );

const Page = async ({ params }: { params: Promise<{ email: string }> }) => {
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });
  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  const { email } = await params;

  return (
    <ShellMainAppDir backPath="/bookings/clients">
      <ClientDetailView email={email} />
    </ShellMainAppDir>
  );
};

export default Page;
