import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LessonPage } from "@/components/learn/LessonPage";
import { LESSONS } from "@/lib/lessons";
import { currentTeam } from "@/lib/server/auth";
import { getProgress } from "@/lib/server/progress";

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
  const lesson = LESSONS[Number((await params).n) - 1];
  return { title: `${lesson ? lesson.title : "Lesson"} · Pokerbot Showdown` };
}

export default async function Lesson({ params }: { params: Promise<{ n: string }> }) {
  const n = Number((await params).n);
  if (!LESSONS.some((l) => l.n === n)) notFound();
  const team = await currentTeam();
  if (!team) redirect("/");
  return <LessonPage n={n} team={{ name: team.name, color: team.color }} done={await getProgress(team.id)} />;
}
