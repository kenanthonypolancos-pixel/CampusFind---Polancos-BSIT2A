"use client";

import Link from "next/link";
import Image from "next/image";
import { formatDate } from "@/lib/format";

export default function ItemCard({ item }) {
  return (
    <Link
      href={`/items/${item.id}`}
      className="group overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative flex h-48 items-center justify-center bg-gray-100">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-sm text-gray-400">No photo</span>
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide text-white ${
            item.type === "lost" ? "bg-orange-600" : "bg-emerald-600"
          }`}
        >
          {item.type}
        </span>
      </div>
      <div className="p-4">
        <div className="mb-1 flex items-start justify-between gap-2">
          <h2 className="font-semibold text-gray-900 group-hover:text-blue-700">
            {item.title}
          </h2>
          <span
            className={`shrink-0 rounded-full px-2 py-1 text-xs ${
              item.status === "open"
                ? "bg-blue-50 text-blue-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {item.status === "open" ? "Open" : "Returned"}
          </span>
        </div>
        <p className="text-sm text-gray-600">{item.location}</p>
        <p className="mt-2 text-xs text-gray-500">{formatDate(item.event_date)}</p>
      </div>
    </Link>
  );
}
