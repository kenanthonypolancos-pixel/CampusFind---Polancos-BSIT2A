"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Notice from "@/components/Notice";
import { supabase } from "@/lib/supabase";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    if (!supabase) {
      setError("Add your Supabase URL and anon key to .env.local, then restart the app.");
      setBusy(false);
      return;
    }
    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } }
    });
    if (authError) {
      setError(authError.message);
      setBusy(false);
      return;
    }
    router.push("/");
  };

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <section className="rounded-lg border border-gray-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-gray-600">Join your campus lost-and-found community.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Notice>{error}</Notice>
          <div>
            <label htmlFor="full-name" className="form-label">Full name</label>
            <input id="full-name" autoComplete="name" required maxLength={120} value={fullName} onChange={(event) => setFullName(event.target.value)} className="form-input" />
          </div>
          <div>
            <label htmlFor="email" className="form-label">Email</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="form-input" />
          </div>
          <div>
            <label htmlFor="password" className="form-label">Password</label>
            <input id="password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} className="form-input" />
            <p className="mt-1 text-xs text-gray-500">Use at least 6 characters.</p>
          </div>
          <button type="submit" disabled={busy} className="primary-button w-full">{busy ? "Creating account..." : "Register"}</button>
        </form>
        <p className="mt-5 text-center text-sm text-gray-600">
          Already registered? <Link href="/login" className="font-medium text-blue-700 hover:underline">Log in</Link>
        </p>
      </section>
    </main>
  );
}
