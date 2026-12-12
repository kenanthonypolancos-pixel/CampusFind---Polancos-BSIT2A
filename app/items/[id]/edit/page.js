"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ItemForm from "@/components/ItemForm";
import Notice from "@/components/Notice";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";

export default function EditItemPage() {
  const { id } = useParams();
  const { user, profile, loading: authLoading } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };
    if (!supabase || !user) {
      setLoading(false);
      return () => { active = false; };
    }
    supabase.from("items").select("*").eq("id", id).maybeSingle().then(({ data, error: queryError }) => {
      if (!active) return;
      if (queryError) setError(queryError.message);
      else if (!data) setError("This item could not be found.");
      else if (data.user_id !== user.id && profile?.role !== "admin") setError("Only the poster or an admin can edit this item.");
      else setItem(data);
      setLoading(false);
    });
    return () => { active = false; };
  }, [authLoading, id, profile?.role, user]);

  if (authLoading || loading) return <main className="mx-auto max-w-2xl px-4 py-12 text-gray-500">Loading item...</main>;
  if (!user) return <main className="mx-auto max-w-2xl px-4 py-12"><Link className="text-blue-700 hover:underline" href="/login">Log in to continue</Link></main>;
  if (error || !item) return <main className="mx-auto max-w-2xl space-y-4 px-4 py-12"><Notice>{error || "Item not found."}</Notice><Link href="/" className="text-sm font-medium text-blue-700 hover:underline">Back to listings</Link></main>;

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Edit listing</h1>
      <p className="mb-6 text-gray-600">Update the details on your listing.</p>
      <ItemForm item={item} />
    </main>
  );
}
