"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

export default function Navbar() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");

  const logout = async () => {
    setError("");
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    router.push("/");
  };

  return (
    <header className="border-b border-gray-200 bg-white">
      <nav className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-xl font-bold tracking-tight text-blue-700">
          CampusFind
        </Link>
        <button
          type="button"
          className="rounded-md border border-gray-300 px-3 py-2 text-sm sm:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
        >
          Menu
        </button>
        <div
          className={`${menuOpen ? "flex" : "hidden"} absolute left-0 right-0 top-[57px] z-10 flex-col gap-3 border-b border-gray-200 bg-white p-4 sm:static sm:flex sm:flex-row sm:items-center sm:border-0 sm:bg-transparent sm:p-0`}
        >
          <Link
            href="/items/new"
            className="rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
          >
            Post item
          </Link>
          {!loading && user ? (
            <>
              <Link href="/profile" className="text-center text-sm text-gray-700 hover:text-blue-700">
                {profile?.full_name || user.email}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Log out
              </button>
            </>
          ) : !loading ? (
            <>
              <Link href="/login" className="text-center text-sm text-gray-700 hover:text-blue-700">
                Log in
              </Link>
              <Link href="/register" className="text-center text-sm text-gray-700 hover:text-blue-700">
                Register
              </Link>
            </>
          ) : null}
          {error ? <span className="text-sm text-red-700">{error}</span> : null}
        </div>
      </nav>
    </header>
  );
}
