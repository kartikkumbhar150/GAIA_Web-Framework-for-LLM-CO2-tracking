"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";

export default function OAuthCallback() {
  const { data: session, status } = useSession();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;

    const email = session?.user?.email;
    const name = session?.user?.name;

    if (!email) {
      setError("No email address was returned by your sign-in provider. Return to sign in and try another method.");
      return;
    }

    (async () => {
      try {
        const response = await fetch("/api/oauth-jwt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, name }),
          credentials: "include",
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Could not create your session. Return to sign in and try again.");
        }

        await new Promise((resolve) => setTimeout(resolve, 300));
        window.location.replace("/dashboard");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Authentication failed. Return to sign in and try again."
        );
      }
    })();
  }, [status, session]);

  return (
    <div className="min-h-screen bg-white px-6 py-16 text-slate-900">
      <main className="mx-auto w-full max-w-sm">
        <div className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-green-700" aria-hidden="true" />
          <span className="text-base font-semibold tracking-tight text-slate-900">GAIA</span>
        </div>

        {error ? (
          <div className="mt-8 space-y-4">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sign-in failed</h1>
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <div className="mt-8">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Signing in</h1>
            <p className="mt-2 text-sm text-slate-600">Signing you in…</p>
          </div>
        )}
      </main>
    </div>
  );
}
