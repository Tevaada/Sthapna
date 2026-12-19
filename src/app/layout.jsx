import "./globals.css";
import ToastProvider from "@/components/ui/feedback/ToastProvider";
import AuthProvider from "@/features/auth/context/AuthProvider";
import {
  inter,
  notoSansKhmer,
} from "@/config/fonts";

export const metadata = {
  title: "Sthapna",
  description:
    "Student Project Collaboration & Management System",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSansKhmer.variable}`}
    >
      <body className="font-sans antialiased">
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}