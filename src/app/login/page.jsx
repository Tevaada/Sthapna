
import AuthLayout from "@/features/auth/components/AuthLayout";
import LoginForm from "@/features/auth/components/LoginForm";
import GuestGuard from "@/features/auth/components/GuestGuard";

export const metadata = {
  title: "Sign In | Sthapna",
  description: "Sign in to your Sthapna workspace.",
};

export default function LoginPage() {
  return (
    <GuestGuard>
      <AuthLayout
        title="Welcome back"
        description="Enter your credentials to access your workspace."
      >
        <LoginForm />
      </AuthLayout>
    </GuestGuard>
  );
}
