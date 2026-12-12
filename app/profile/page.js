"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ItemCard from "@/components/ItemCard";
import Notice from "@/components/Notice";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { formatDate } from "@/lib/format";

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState("");
  const [posts, setPosts] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setFullName(profile?.full_name || "");
  }, [profile]);

  const loadProfileData = useCallback(async () => {
    if (!user || !supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: postData, error: postError }, { data: claimData, error: claimError }] =
      await Promise.all([
        supabase.from("items").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("claims").select("*, items(id, title, type, status, event_date)").eq("user_id", user.id).order("created_at", { ascending: false })
      ]);
    setError(postError?.message || claimError?.message || "");
    setPosts(postData || []);
    setClaims(claimData || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!authLoading) loadProfileData();
  }, [authLoading, loadProfileData]);

  const updateName = async (event) => {
    event.preventDefault();
    if (!supabase || !user) return;
    setBusy(true);
    setError("");
    setSuccess("");
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim() })
      .eq("id", user.id);
    if (updateError) setError(updateError.message);
    else {
      try {
        await refreshProfile();
        setSuccess("Your name has been updated.");
      } catch (refreshError) {
        setError(refreshError.message);
      }
    }
    setBusy(false);
  };

  const deleteAccount = async () => {
    if (!window.confirm("Permanently delete your account and all your posts, claims, and comments? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    const { error: deleteError } = await supabase.rpc("delete_my_account");
    if (deleteError) {
      setError(deleteError.message);
      setBusy(false);
      return;
    }
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(`Account deleted, but signing out failed: ${signOutError.message}`);
      setBusy(false);
      return;
    }
    router.replace("/");
  };

  if (authLoading) return <main className="mx-auto max-w-4xl px-4 py-12 text-gray-500">Loading profile...</main>;
  if (!user) {
    return <main className="mx-auto max-w-4xl px-4 py-12"><h1 className="text-2xl font-bold">Your profile</h1><p className="mt-2 text-gray-600">Log in to view your account.</p><Link href="/login" className="primary-button mt-5">Log in</Link></main>;
  }

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-3xl font-bold">Your profile</h1>
        <p className="mt-1 text-gray-600">{user.email}</p>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-bold">Account details</h2>
        <form onSubmit={updateName} className="mt-4 max-w-md space-y-4">
          <Notice>{error}</Notice>
          <Notice tone="success">{success}</Notice>
          <div>
            <label htmlFor="full-name" className="form-label">Full name</label>
            <input id="full-name" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={120} className="form-input" />
          </div>
          <button type="submit" disabled={busy} className="primary-button">Save name</button>
        </form>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">My posts</h2>
          <Link href="/items/new" className="text-sm font-semibold text-blue-700 hover:underline">Post an item</Link>
        </div>
        {loading ? <p className="text-sm text-gray-500">Loading your posts...</p> : posts.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{posts.map((item) => <ItemCard key={item.id} item={item} />)}</div>
        ) : <div className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-600">You haven&apos;t posted any items yet.</div>}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">My claims</h2>
        {loading ? <p className="text-sm text-gray-500">Loading your claims...</p> : claims.length ? (
          <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
            {claims.map((claim) => (
              <li key={claim.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  {claim.items ? <Link href={`/items/${claim.items.id}`} className="font-semibold text-blue-700 hover:underline">{claim.items.title}</Link> : <span className="font-semibold">Listing unavailable</span>}
                  <p className="mt-1 text-sm text-gray-600">Submitted {formatDate(claim.created_at?.slice(0, 10))}</p>
                </div>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs capitalize text-gray-700">{claim.status}</span>
              </li>
            ))}
          </ul>
        ) : <div className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-600">You haven&apos;t claimed any items.</div>}
      </section>

      <section className="rounded-lg border border-red-200 bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold text-red-800">Delete account</h2>
        <p className="mt-1 text-sm text-gray-600">This permanently deletes your account and associated CampusFind data.</p>
        <button type="button" disabled={busy} onClick={deleteAccount} className="mt-4 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">Delete my account</button>
      </section>
    </main>
  );
}
