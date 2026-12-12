"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import Notice from "@/components/Notice";

const blankItem = {
  type: "lost",
  title: "",
  description: "",
  location: "",
  event_date: "",
  image_url: null
};

export default function ItemForm({ item = null }) {
  const router = useRouter();
  const { user } = useAuth();
  const [values, setValues] = useState(item || blankItem);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setValues(item || blankItem);
  }, [item]);

  const change = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!supabase || !user) {
      setError("Please log in before posting an item.");
      return;
    }
    setBusy(true);
    setError("");

    try {
      let imageUrl = values.image_url || null;
      if (photo) {
        const safeName = photo.name.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
        const path = `${user.id}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("item-images")
          .upload(path, photo, { contentType: photo.type, upsert: false });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from("item-images").getPublicUrl(path);
        imageUrl = data.publicUrl;
      }

      const payload = {
        type: values.type,
        title: values.title.trim(),
        description: values.description.trim(),
        location: values.location.trim(),
        event_date: values.event_date,
        image_url: imageUrl
      };

      if (item) {
        const { error: updateError } = await supabase
          .from("items")
          .update(payload)
          .eq("id", item.id);
        if (updateError) throw updateError;
        router.push(`/items/${item.id}`);
      } else {
        const { data, error: insertError } = await supabase
          .from("items")
          .insert({ ...payload, user_id: user.id })
          .select("id")
          .single();
        if (insertError) throw insertError;
        router.push(`/items/${data.id}`);
      }
      router.refresh();
    } catch (submitError) {
      setError(submitError.message || "Could not save this item.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5 rounded-lg border border-gray-200 bg-white p-5 sm:p-7">
      <Notice>{error}</Notice>
      <div>
        <label htmlFor="type" className="form-label">Listing type</label>
        <select id="type" name="type" value={values.type} onChange={change} className="form-input">
          <option value="lost">I lost something</option>
          <option value="found">I found something</option>
        </select>
      </div>
      <div>
        <label htmlFor="title" className="form-label">Title</label>
        <input id="title" name="title" value={values.title} onChange={change} required maxLength={120} className="form-input" />
      </div>
      <div>
        <label htmlFor="description" className="form-label">Description</label>
        <textarea id="description" name="description" value={values.description || ""} onChange={change} rows={5} required className="form-input" />
      </div>
      <div>
        <label htmlFor="location" className="form-label">Location</label>
        <input id="location" name="location" value={values.location} onChange={change} required maxLength={160} className="form-input" />
      </div>
      <div>
        <label htmlFor="event_date" className="form-label">Date lost or found</label>
        <input id="event_date" name="event_date" type="date" value={values.event_date || ""} onChange={change} required className="form-input" />
      </div>
      <div>
        <label htmlFor="photo" className="form-label">Photo (optional)</label>
        <input
          id="photo"
          type="file"
          accept="image/*"
          onChange={(event) => setPhoto(event.target.files?.[0] || null)}
          className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-medium file:text-blue-700"
        />
        {values.image_url ? (
          <div className="mt-3 flex items-center gap-3">
            <Image src={values.image_url} alt="Current item" width={64} height={64} unoptimized className="h-16 w-16 rounded object-cover" />
            <span className="text-sm text-gray-500">A new photo replaces the current one.</span>
          </div>
        ) : null}
      </div>
      <button type="submit" disabled={busy} className="primary-button w-full sm:w-auto">
        {busy ? "Saving..." : item ? "Save changes" : "Post item"}
      </button>
    </form>
  );
}
