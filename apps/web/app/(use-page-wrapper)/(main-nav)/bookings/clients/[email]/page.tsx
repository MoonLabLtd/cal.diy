import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import type { PageProps } from "app/_types";
import { _generateMetadata, getTranslate } from "app/_utils";
import { ShellMainAppDir } from "app/(use-page-wrapper)/(main-nav)/ShellMainAppDir";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ClientDetail } from "~/clients/components/ClientDetail";

export const generateMetadata = async ({ params }: { params: Promise<{ email: string }> }) => {
  const { email } = await params;
  const decodedEmail = decodeURIComponent(email);
  return await _generateMetadata(
    (t) => t("client_detail"),
    (t) => t("client_detail_description", { email: decodedEmail }),
    undefined,
    undefined,
    `/bookings/clients/${email}`
  );
};

const Page = async ({ params }: PageProps) => {
  const { email } = await params;
  const t = await getTranslate();
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });

  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  // Ensure email is a string
  const emailString = Array.isArray(email) ? email[0] : email;

  if (!emailString) {
    return redirect("/bookings/clients");
  }

  return (
    <ShellMainAppDir>
      <ClientDetail email={emailString} />
    </ShellMainAppDir>
  );
};

export default Page;
