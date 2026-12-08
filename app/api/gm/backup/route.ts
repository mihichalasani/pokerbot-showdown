import { isGm } from "@/lib/server/auth";
import { type Backup, backupProblem, exportBackup, importBackup } from "@/lib/server/backup";

// GET: download the backup file (every team, join code, saved bot and the event state).
// POST the same file: replace everything on this server with it. GM only, like every /gm route.

const denied = () => Response.json({ error: "Wrong GM key" }, { status: 401 });

export async function GET(req: Request) {
  if (!isGm(req)) return denied();
  const backup = await exportBackup();
  const stamp = new Date(backup.exportedAt).toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return new Response(JSON.stringify(backup), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="pokerbot-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: Request) {
  if (!isGm(req)) return denied();
  const body = await req.json().catch(() => null);
  const problem = backupProblem(body);
  if (problem) return Response.json({ error: problem }, { status: 400 });
  await importBackup(body as Backup);
  return Response.json({ ok: true, teams: (body as Backup).teams.length });
}
