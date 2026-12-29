
import AuthLayout from "@/features/auth/components/AuthLayout";
import RegisterForm from "@/features/auth/components/RegisterForm";
import GuestGuard from "@/features/auth/components/GuestGuard";
import { authDestination } from "@/features/auth/utils/authDestination";

export const metadata = {
  title: "Sign Up | Sthapna",
  description: "Create your Sthapna account.",
};

export default async function SignupPage({ searchParams }) {
  const destination = authDestination((await searchParams).next);
  return (
    <GuestGuard destination={destination}>
      <AuthLayout
        title="Create an account"
        description="Create your Sthapna account as a student or teacher."
      >
        <RegisterForm destination={destination} />
      </AuthLayout>
    </GuestGuard>
  );
}
