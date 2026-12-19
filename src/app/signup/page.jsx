
import AuthLayout from "@/features/auth/components/AuthLayout";
import RegisterForm from "@/features/auth/components/RegisterForm";
import GuestGuard from "@/features/auth/components/GuestGuard";

export const metadata = {
  title: "Sign Up | Sthapna",
  description: "Create your Sthapna account.",
};

export default function SignupPage() {
  return (
    <GuestGuard>
      <AuthLayout
        title="Create an account"
        description="Start your collaboration journey with Sthapna."
      >
        <RegisterForm />
      </AuthLayout>
    </GuestGuard>
  );
}
