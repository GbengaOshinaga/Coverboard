import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * Locations are set up by admins and managers. Staff aren't linked here, and
 * opening the address directly sends them back to Settings.
 */
export default async function LocationsLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const role = (session.user as Record<string, unknown>).role;
  if (role !== "ADMIN" && role !== "MANAGER") redirect("/settings");
  return <>{children}</>;
}
