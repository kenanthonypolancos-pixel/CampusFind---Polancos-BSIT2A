"use client";

export function formatDate(date) {
  if (!date) return "Date not specified";
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

export function errorMessage(error, fallback) {
  return error?.message || fallback;
}
