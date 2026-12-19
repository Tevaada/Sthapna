
import AuthGuard from "@/features/auth/components/AuthGuard";

export default function WorkspacesLayout({ children }) {
  return (
    <AuthGuard>
      {children}
    </AuthGuard>
  );
}
