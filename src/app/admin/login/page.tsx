import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/Admin/AdminLoginForm";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user && (user.role === "ADMIN" || user.role === "MODERATOR")) {
    redirect("/admin");
  }

  return <AdminLoginForm dbConfigured={isDatabaseConfigured()} />;
}
