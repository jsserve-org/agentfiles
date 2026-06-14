import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSession } from "@/lib/session";

export default async function SignUpPage() {
  if (await getSession()) redirect("/dashboard");
  return (
    <div className="flex min-h-full flex-1 items-center justify-center p-6">
      <AuthForm mode="sign-up" />
    </div>
  );
}
