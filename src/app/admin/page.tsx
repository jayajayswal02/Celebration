import { redirect } from "next/navigation";
import { AdminWorkspace } from "@/components/Admin/AdminWorkspace";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/admin/login");
  }
  if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
    redirect("/dashboard");
  }

  return <AdminWorkspace admin={user} />;
}
