import { publicEvent } from "@/lib/server/snapshot";

// GET: phase, build clock, server time, team names and the latest scrimmage. Public: no settings, no codes.
// Polled by every laptop, so it reads one snapshot key (lib/server/snapshot.ts).

export async function GET() {
  return Response.json(await publicEvent(), { headers: { "Cache-Control": "no-store" } });
}
