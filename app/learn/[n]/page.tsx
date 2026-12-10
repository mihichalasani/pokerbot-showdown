import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LessonPage } from "@/components/learn/LessonPage";
import { lessonsFor } from "@/lib/lessons";
import { currentTeam } from "@/lib/server/auth";
import { getProgress } from "@/lib/server/progress";
import { v2Enabled } from "@/lib/server/v2";

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
  const lesson = lessonsFor(v2Enabled())[Number((await params).n) - 1];
  return { title: `${lesson ? lesson.title : "Lesson"} · Pokerbot Showdown` };
}

export default async function Lesson({ params }: { params: Promise<{ n: string }> }) {
  const n = Number((await params).n);
  const v2 = v2Enabled();
  if (!lessonsFor(v2).some((lesson) => lesson.n === n)) notFound();
  const team = await currentTeam();
  if (!team) redirect("/");
  return <LessonPage n={n} team={{ name: team.name, color: team.color }} done={await getProgress(team.id)} v2={v2} />;
}
