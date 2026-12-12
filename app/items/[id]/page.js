"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Notice from "@/components/Notice";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { formatDate } from "@/lib/format";

export default function ItemDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, profile } = useAuth();
  const [item, setItem] = useState(null);
  const [claims, setClaims] = useState([]);
  const [comments, setComments] = useState([]);
  const [proof, setProof] = useState("");
  const [newComment, setNewComment] = useState("");
  const [editingComment, setEditingComment] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState("error");

  const loadPage = useCallback(async () => {
    if (!supabase) {
      setError("Add your Supabase URL and anon key to .env.local, then restart the app.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    const [{ data: itemData, error: itemError }, { data: commentData, error: commentError }] =
      await Promise.all([
        supabase
          .from("items")
          .select("*, profiles(full_name)")
          .eq("id", id)
          .maybeSingle(),
        supabase
          .from("comments")
          .select("*, profiles(full_name)")
          .eq("item_id", id)
          .order("created_at", { ascending: true })
      ]);

    if (itemError) setError(itemError.message);
    else if (!itemData) setError("This listing could not be found.");
    else setItem(itemData);

    if (commentError) setError((current) => current || commentError.message);
    else setComments(commentData || []);

    if (user) {
      const { data: claimData, error: claimError } = await supabase
        .from("claims")
        .select("*, profiles(full_name)")
        .eq("item_id", id)
        .order("created_at", { ascending: true });
      if (claimError) setError((current) => current || claimError.message);
      else setClaims(claimData || []);
    } else {
      setClaims([]);
    }
    setLoading(false);
  }, [id, user]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const owner = Boolean(user && item?.user_id === user.id);
  const admin = profile?.role === "admin";
  const canManage = owner || admin;
  const ownClaim = claims.find((claim) => claim.user_id === user?.id);

  const runAction = async (action, successText) => {
    setBusy(true);
    setError("");
    setNotice("");
    const { error: actionError } = await action();
    if (actionError) setError(actionError.message);
    else {
      setNotice(successText);
      setNoticeTone("success");
      await loadPage();
    }
    setBusy(false);
  };

  const deleteItem = async () => {
    if (!window.confirm("Delete this listing? This will also delete its claims and comments.")) return;
    setBusy(true);
    const { error: deleteError } = await supabase.from("items").delete().eq("id", item.id);
    if (deleteError) {
      setError(deleteError.message);
      setBusy(false);
      return;
    }
    router.push("/");
  };

  const toggleReturned = async () => {
    await runAction(
      () => supabase.from("items").update({ status: item.status === "open" ? "returned" : "open" }).eq("id", item.id),
      item.status === "open" ? "Listing marked as returned." : "Listing reopened."
    );
  };

  const submitClaim = async (event) => {
    event.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    await runAction(
      () => supabase.from("claims").insert({
        item_id: item.id,
        user_id: user.id,
        proof_details: proof.trim()
      }),
      "Your claim was submitted."
    );
    setProof("");
  };

  const decideClaim = async (claim, status) => {
    setBusy(true);
    setError("");
    setNotice("");
    const { error: claimError } = await supabase
      .from("claims")
      .update({ status })
      .eq("id", claim.id);
    if (claimError) {
      setError(claimError.message);
      setBusy(false);
      return;
    }
    if (status === "approved") {
      const { error: itemError } = await supabase
        .from("items")
        .update({ status: "returned" })
        .eq("id", item.id);
      if (itemError) {
        setError(`Claim approved, but the listing could not be marked returned: ${itemError.message}`);
        await loadPage();
        setBusy(false);
        return;
      }
    }
    setNotice(`Claim ${status}.`);
    setNoticeTone("success");
    await loadPage();
    setBusy(false);
  };

  const cancelClaim = async (claim) => {
    if (!window.confirm("Cancel your claim?")) return;
    await runAction(
      () => supabase.from("claims").delete().eq("id", claim.id),
      "Your claim was canceled."
    );
  };

  const addComment = async (event) => {
    event.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (!newComment.trim()) return;
    await runAction(
      () => supabase.from("comments").insert({
        item_id: item.id,
        user_id: user.id,
        content: newComment.trim()
      }),
      "Comment added."
    );
    setNewComment("");
  };

  const saveComment = async (comment) => {
    if (!editContent.trim()) {
      setError("Comment cannot be empty.");
      return;
    }
    await runAction(
      () => supabase.from("comments").update({ content: editContent.trim() }).eq("id", comment.id),
      "Comment updated."
    );
    setEditingComment(null);
  };

  const deleteComment = async (comment) => {
    if (!window.confirm("Delete this comment?")) return;
    await runAction(
      () => supabase.from("comments").delete().eq("id", comment.id),
      "Comment deleted."
    );
  };

  if (loading) return <main className="mx-auto max-w-4xl px-4 py-12 text-gray-500">Loading listing...</main>;
  if (error && !item) {
    return <main className="mx-auto max-w-4xl space-y-4 px-4 py-12"><Notice>{error}</Notice><Link href="/" className="text-sm font-medium text-blue-700 hover:underline">Back to listings</Link></main>;
  }
  if (!item) return null;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <Link href="/" className="text-sm font-medium text-blue-700 hover:underline">← All listings</Link>
      <Notice>{error}</Notice>
      <Notice tone={noticeTone}>{notice}</Notice>

      <article className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        {item.image_url ? (
          <Image src={item.image_url} alt={item.title} width={1200} height={800} unoptimized className="max-h-[28rem] w-full bg-gray-100 object-contain" />
        ) : null}
        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase text-white ${item.type === "lost" ? "bg-orange-600" : "bg-emerald-600"}`}>{item.type}</span>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.status === "open" ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-600"}`}>{item.status}</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">{item.title}</h1>
          <p className="mt-3 whitespace-pre-wrap text-gray-700">{item.description}</p>
          <dl className="mt-6 grid gap-4 border-t border-gray-100 pt-5 text-sm sm:grid-cols-3">
            <div><dt className="text-gray-500">Location</dt><dd className="mt-1 font-medium">{item.location}</dd></div>
            <div><dt className="text-gray-500">Date</dt><dd className="mt-1 font-medium">{formatDate(item.event_date)}</dd></div>
            <div><dt className="text-gray-500">Posted by</dt><dd className="mt-1 font-medium">{item.profiles?.full_name || "CampusFind student"}</dd></div>
          </dl>
          {canManage ? (
            <div className="mt-6 flex flex-wrap gap-2 border-t border-gray-100 pt-5">
              <Link href={`/items/${item.id}/edit`} className="secondary-button">Edit listing</Link>
              <button type="button" disabled={busy} onClick={toggleReturned} className="secondary-button">
                {item.status === "open" ? "Mark as returned" : "Reopen"}
              </button>
              <button type="button" disabled={busy} onClick={deleteItem} className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60">Delete</button>
            </div>
          ) : null}
        </div>
      </article>

      <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-bold">Claims</h2>
        {canManage ? (
          claims.length ? (
            <ul className="mt-4 divide-y divide-gray-100">
              {claims.map((claim) => (
                <li key={claim.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{claim.profiles?.full_name || "Student"}</p>
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs capitalize text-gray-700">{claim.status}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{claim.proof_details}</p>
                  <p className="mt-1 text-xs text-gray-500">{formatDate(claim.created_at?.slice(0, 10))}</p>
                  {claim.status === "pending" ? (
                    <div className="mt-3 flex gap-2">
                      <button type="button" disabled={busy} onClick={() => decideClaim(claim, "approved")} className="primary-button">Approve & mark returned</button>
                      <button type="button" disabled={busy} onClick={() => decideClaim(claim, "rejected")} className="secondary-button">Reject</button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-gray-600">No claims yet.</p>
        ) : ownClaim ? (
          <div className="mt-4 rounded-lg bg-gray-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium">Your claim</p>
              <span className="rounded-full bg-white px-2.5 py-1 text-xs capitalize text-gray-700">{ownClaim.status}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{ownClaim.proof_details}</p>
            <p className="mt-1 text-xs text-gray-500">Submitted {formatDate(ownClaim.created_at?.slice(0, 10))}</p>
            <button type="button" disabled={busy} onClick={() => cancelClaim(ownClaim)} className="mt-3 text-sm font-medium text-red-700 hover:underline">Cancel claim</button>
          </div>
        ) : item.status === "open" && user && item.user_id !== user.id ? (
          <form onSubmit={submitClaim} className="mt-4 space-y-3">
            <label htmlFor="proof" className="form-label">Prove this item is yours</label>
            <textarea id="proof" value={proof} onChange={(event) => setProof(event.target.value)} required rows={4} className="form-input" placeholder="Share details only the owner would know..." />
            <button type="submit" disabled={busy} className="primary-button">Submit claim</button>
          </form>
        ) : item.status === "open" && !user ? (
          <p className="mt-3 text-sm text-gray-600"><Link href="/login" className="font-medium text-blue-700 hover:underline">Log in</Link> to submit a claim.</p>
        ) : (
          <p className="mt-3 text-sm text-gray-600">This listing is not accepting new claims.</p>
        )}
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-bold">Comments</h2>
        <ul className="mt-4 divide-y divide-gray-100">
          {comments.map((comment) => (
            <li key={comment.id} className="py-4 first:pt-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{comment.profiles?.full_name || "Student"}</p>
                  <p className="text-xs text-gray-500">{new Date(comment.created_at).toLocaleString()}</p>
                </div>
                {(user?.id === comment.user_id || admin) ? (
                  <div className="flex gap-3 text-sm">
                    {user?.id === comment.user_id ? (
                      <button type="button" onClick={() => { setEditingComment(comment.id); setEditContent(comment.content); }} className="font-medium text-blue-700 hover:underline">Edit</button>
                    ) : null}
                    <button type="button" disabled={busy} onClick={() => deleteComment(comment)} className="font-medium text-red-700 hover:underline">Delete</button>
                  </div>
                ) : null}
              </div>
              {editingComment === comment.id ? (
                <div className="mt-3 space-y-2">
                  <textarea rows={3} value={editContent} onChange={(event) => setEditContent(event.target.value)} className="form-input" />
                  <div className="flex gap-2">
                    <button type="button" disabled={busy} onClick={() => saveComment(comment)} className="primary-button">Save</button>
                    <button type="button" onClick={() => setEditingComment(null)} className="secondary-button">Cancel</button>
                  </div>
                </div>
              ) : <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{comment.content}</p>}
            </li>
          ))}
          {!comments.length ? <li className="py-3 text-sm text-gray-600">No comments yet.</li> : null}
        </ul>
        <form onSubmit={addComment} className="mt-5 space-y-3 border-t border-gray-100 pt-5">
          <label htmlFor="new-comment" className="form-label">Add a comment</label>
          <textarea id="new-comment" rows={3} value={newComment} onChange={(event) => setNewComment(event.target.value)} required className="form-input" placeholder="Ask a question or share helpful information..." />
          <button type="submit" disabled={busy} className="primary-button">{user ? "Post comment" : "Log in to comment"}</button>
        </form>
      </section>
    </main>
  );
}
