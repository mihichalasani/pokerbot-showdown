import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Builder } from "@/components/builder/Builder";
import { currentTeam } from "@/lib/server/auth";
import { latestConfig } from "@/lib/server/configs";
import { getProgress } from "@/lib/server/progress";
import { getSnack } from "@/lib/server/snacks";
import { v2Enabled } from "@/lib/server/v2";

export const metadata: Metadata = { title: "Build · Pokerbot Showdown" };

// Loads the team, its latest save and its lesson progress on the server, so the builder opens with no loading flash.
export default async function BuildPage() {
  const team = await currentTeam();
  if (!team) redirect("/");
  const [latest, done] = await Promise.all([latestConfig(team.id), getProgress(team.id)]);
  const v2 = v2Enabled();
  const snack = v2 ? await getSnack(team.id) : undefined; // null = not picked yet, so the color's snack
  return <Builder team={{ id: team.id, name: team.name, members: team.members, color: team.color }} initial={latest} done={done} v2={v2} snack={snack} />;
}
