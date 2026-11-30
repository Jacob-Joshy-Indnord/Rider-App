"use client";

export default function ConsoleError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-6 py-5 text-sm text-red-900">
      <p className="font-semibold">Something went wrong loading this page.</p>
      <p className="mt-1">The dispatcher service may be unavailable.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-md bg-white px-3 py-1.5 font-medium ring-1 ring-red-300 hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-700"
      >
        Try again
      </button>
    </div>
  );
}
