import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Builder } from "@/components/builder/Builder";
import { currentTeam } from "@/lib/server/auth";
import { latestConfig } from "@/lib/server/configs";

export const metadata: Metadata = { title: "Build · Pokerbot Showdown" };

// Loads the team and its latest save on the server, so the builder opens with no loading flash.
export default async function BuildPage() {
  const team = await currentTeam();
  if (!team) redirect("/");
  const latest = await latestConfig(team.id);
  return <Builder team={{ id: team.id, name: team.name, members: team.members, color: team.color }} initial={latest} />;
}
