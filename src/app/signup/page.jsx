import Link from "next/link";

export default function SignupPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50">

      <h1 className="text-4xl font-bold text-blue-600">
        Sthapna
      </h1>

      <h2 className="mt-4 text-2xl font-semibold text-slate-800">
        Create Account
      </h2>

      <p className="mt-2 text-slate-500">
        Start your collaboration journey.
      </p>

      <Link
        href="/workspaces"
        className="mt-6 rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
      >
        Continue to Workspaces
      </Link>

      <p className="mt-4 text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="text-blue-600 hover:underline">
          Login
        </Link>
      </p>

      <Link
        href="/"
        className="mt-4 text-sm text-slate-500 hover:underline"
      >
        Back to Home
      </Link>

    </main>
  );
}