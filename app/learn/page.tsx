import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LessonList } from "@/components/learn/LessonList";
import { NavLinks } from "@/components/NavLinks";
import { TopBar } from "@/components/TopBar";
import { LESSONS } from "@/lib/lessons";
import { currentTeam } from "@/lib/server/auth";
import { getProgress } from "@/lib/server/progress";

export const metadata: Metadata = { title: "Lessons · Pokerbot Showdown" };

export default async function Lessons() {
  const team = await currentTeam();
  if (!team) redirect("/");
  const done = await getProgress(team.id);
  const next = LESSONS.find((l) => !done.includes(l.n));
  return (
    <main className="page">
      <TopBar team={team}><NavLinks current="learn" done={done.length} /></TopBar>
      <section className="panel" style={{ padding: "24px 26px", display: "grid", gap: 16, maxWidth: 760 }}>
        <h1 style={{ fontSize: 36 }}>Lessons</h1>
        <p style={{ margin: 0 }}>
          Eight short lessons, about 20 minutes in all. Each one ends with a quick check, and passing it unlocks the
          settings it explains. Your teammate&apos;s progress counts for you too.
        </p>
        {next && <div><Link href={`/learn/${next.n}`} className="btn btn-primary" style={{ textDecoration: "none" }}>{done.length ? "Continue" : "Start"}: {next.title}</Link></div>}
        <LessonList done={done} />
      </section>
    </main>
  );
}
