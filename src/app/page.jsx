import Link from "next/link";
import WelcomeMessage from "@/components/home/WelcomeMessage";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50">

      <WelcomeMessage />

      <div className="mt-8 flex gap-4">

        <Link
          href="/login"
          className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
        >
          Get Started
        </Link>

        <Link
          href="/signup"
          className="rounded-lg border border-blue-600 px-6 py-3 text-blue-600 hover:bg-blue-50"
        >
          Create Account
        </Link>

      </div>

    </main>
  );
}