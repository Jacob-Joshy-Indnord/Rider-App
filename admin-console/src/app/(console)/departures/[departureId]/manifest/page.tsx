import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NotFoundError, getConsoleApi, type DepartureManifest } from "@/lib/api";
import { consoleTimeZone } from "@/lib/format";
import { DASHBOARD_PATH } from "@/lib/routes";
import { redirectOnAuthError, requireSessionToken } from "@/lib/session";
import { ManifestView } from "./manifest-view";

export const metadata: Metadata = { title: "Departure manifest · Dispatcher console" };

export default async function ManifestPage({ params }: { params: Promise<{ departureId: string }> }) {
  const { departureId } = await params;
  const token = await requireSessionToken();
  let manifest: DepartureManifest;
  try {
    manifest = await getConsoleApi().getManifest(token, departureId);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    redirectOnAuthError(error);
  }

  return (
    <div className="space-y-6">
      <Link
        href={DASHBOARD_PATH}
        className="inline-flex text-sm text-sky-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
      >
        <span aria-hidden="true">←&nbsp;</span>All trips
      </Link>
      <ManifestView manifest={manifest} timeZone={consoleTimeZone()} />
    </div>
  );
}
