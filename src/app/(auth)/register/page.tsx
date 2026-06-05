import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = {
  title: "Register | Guild Commander",
};

export default function RegisterPage() {
  return (
    <div>
      <h2 className="mb-6 text-xl font-semibold">Create your account</h2>
      <RegisterForm />
    </div>
  );
}
