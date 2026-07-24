import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { buildLegacyRequest } from "@lib/buildLegacyRequest";
import type { PageProps } from "app/_types";
import { _generateMetadata, getTranslate } from "app/_utils";
import { ShellMainAppDirBackButton } from "app/(use-page-wrapper)/(main-nav)/ShellMainAppDirBackButton";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import ClientDetailView from "~/bookings/views/client-detail-view";

export const generateMetadata = async ({ params }: { params: Promise<{ email: string }> }) => {
  const email = decodeURIComponent((await params).email);
  return await _generateMetadata(
    (t) => t("client_detail"),
    (t) => t("client_detail_description"),
    undefined,
    undefined,
    `/bookings/clients/${email}`
  );
};

const Page = async ({ params }: PageProps) => {
  const t = await getTranslate();
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });

  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  const email = decodeURIComponent((await params).email);

  return (
    <ShellMainAppDirBackButton>
      <ClientDetailView userId={session.user.id} clientEmail={email} />
    </ShellMainAppDirBackButton>
  );
};

export default Page;
