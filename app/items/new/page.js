"use client";

import Link from "next/link";
import ItemForm from "@/components/ItemForm";
import { useAuth } from "@/components/AuthProvider";

export default function NewItemPage() {
  const { user, loading } = useAuth();

  if (loading) return <main className="mx-auto max-w-2xl px-4 py-12 text-gray-500">Loading...</main>;
  if (!user) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-2xl font-bold">Log in to post an item</h1>
        <p className="mt-2 text-gray-600">You need an account to create a listing.</p>
        <Link href="/login" className="primary-button mt-5">Log in</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Post an item</h1>
      <p className="mb-6 text-gray-600">Add details to help the right person find it.</p>
      <ItemForm />
    </main>
  );
}
