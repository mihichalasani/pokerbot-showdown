import { notFound, redirect } from "next/navigation";
import { SnackPicker } from "@/components/snack/SnackPicker";
import { lookFor } from "@/components/snack/snackLook";
import { currentTeam } from "@/lib/server/auth";
import { getProgress } from "@/lib/server/progress";
import { getSnack } from "@/lib/server/snacks";
import { v2Enabled } from "@/lib/server/v2";

export const dynamic = "force-dynamic";

// "Your snack": the team's Snack Squad character. v2 only. Shown once after a team first joins, and
// always reachable from the top bar. Picking is cosmetic, so it stays open after the lock.
export default async function SnackPage() {
  if (!v2Enabled()) notFound();
  const team = await currentTeam();
  if (!team) redirect("/");
  const [picked, done] = await Promise.all([getSnack(team.id), getProgress(team.id)]);
  return <SnackPicker team={{ name: team.name, color: team.color }} initial={picked ?? lookFor(team.color)} done={done.length} />;
}
