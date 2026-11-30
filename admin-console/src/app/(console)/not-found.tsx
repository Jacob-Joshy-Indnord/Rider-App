import Link from "next/link";
import { DASHBOARD_PATH } from "@/lib/routes";

export default function ConsoleNotFound() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold text-slate-900">Departure not found</h1>
      <p className="text-sm text-slate-700">It may have been removed from today&apos;s schedule.</p>
      <Link href={DASHBOARD_PATH} className="text-sm text-sky-800 underline underline-offset-4">
        Back to all trips
      </Link>
    </div>
  );
}
