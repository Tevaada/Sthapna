import AuthenticatedLayout from "../workspaces/layout";
import AccountSettings from "@/features/auth/components/AccountSettings";

export const metadata = { title: "Account Settings | Sthapna" };

export default function AccountPage() {
  return <AuthenticatedLayout><AccountSettings /></AuthenticatedLayout>;
}
