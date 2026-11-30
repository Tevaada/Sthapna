import "./globals.css";

export const metadata = {
  title: "Sthapna",
  description:
    "Student Project Collaboration & Management System",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}