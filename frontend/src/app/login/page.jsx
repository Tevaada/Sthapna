
import AuthLayout from "@/features/auth/components/AuthLayout";
import LoginForm from "@/features/auth/components/LoginForm";
import GuestGuard from "@/features/auth/components/GuestGuard";
import { authDestination } from "@/features/auth/utils/authDestination";

export const metadata = {
  title: "Sign In | Sthapna",
  description: "Sign in to your Sthapna workspace.",
};

export default async function LoginPage({ searchParams }) {
  const destination = authDestination((await searchParams).next);
  return (
    <GuestGuard destination={destination}>
      <AuthLayout
        title="Welcome back"
        description="Sign in to your Sthapna account."
      >
        <LoginForm destination={destination} />
      </AuthLayout>
    </GuestGuard>
  );
}
