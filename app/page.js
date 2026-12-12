"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ItemCard from "@/components/ItemCard";
import Notice from "@/components/Notice";
import { supabase } from "@/lib/supabase";

export default function HomePage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("open");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim().toLowerCase()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const loadItems = async () => {
      if (!supabase) {
        setError("Add your Supabase URL and anon key to .env.local, then restart the app.");
        setLoading(false);
        return;
      }
      setLoading(true);
      let query = supabase
        .from("items")
        .select("*, profiles(full_name)")
        .order("created_at", { ascending: false });
      if (type !== "all") query = query.eq("type", type);
      if (status !== "all") query = query.eq("status", status);
      const { data, error: queryError } = await query;
      if (!active) return;
      if (queryError) setError(queryError.message);
      else {
        setError("");
        setItems(data || []);
      }
      setLoading(false);
    };
    loadItems();
    return () => {
      active = false;
    };
  }, [type, status]);

  const filteredItems = useMemo(() => {
    if (!debouncedSearch) return items;
    return items.filter((item) =>
      [item.title, item.description, item.location]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(debouncedSearch))
    );
  }, [items, debouncedSearch]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Campus community</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Lost something? Found something?
          </h1>
          <p className="mt-2 text-gray-600">Find its way back to its owner with CampusFind.</p>
        </div>
        <Link href="/items/new" className="primary-button shrink-0">Post an item</Link>
      </div>

      <section aria-label="Search listings" className="mb-6 grid gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-[1fr_180px_180px]">
        <label className="sr-only" htmlFor="search-items">Search items</label>
        <input
          id="search-items"
          className="form-input"
          type="search"
          placeholder="Search title, description, or location"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="sr-only" htmlFor="filter-type">Filter by type</label>
        <select id="filter-type" className="form-input" value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">All types</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
        <label className="sr-only" htmlFor="filter-status">Filter by status</label>
        <select id="filter-status" className="form-input" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="open">Open</option>
          <option value="returned">Returned</option>
          <option value="all">All statuses</option>
        </select>
      </section>

      <Notice>{error}</Notice>
      {loading ? (
        <p className="py-12 text-center text-gray-500">Loading listings...</p>
      ) : filteredItems.length ? (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => <ItemCard key={item.id} item={item} />)}
        </section>
      ) : !error ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white px-5 py-14 text-center">
          <h2 className="font-semibold text-gray-900">No listings found</h2>
          <p className="mt-1 text-sm text-gray-600">Try changing your filters or post a new item.</p>
        </div>
      ) : null}
    </main>
  );
}
