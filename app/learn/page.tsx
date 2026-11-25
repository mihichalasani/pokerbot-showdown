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
          New to poker? These eight short lessons explain everything the builder asks you, about 20 minutes in all,
          each with a quick check at the end. They&apos;re optional: if you already know poker, go straight to
          your bot.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {next && <Link href={`/learn/${next.n}`} className="btn btn-primary" style={{ textDecoration: "none" }}>{done.length ? "Continue" : "Start"}: {next.title}</Link>}
          <Link href="/build" className="btn" style={{ textDecoration: "none" }}>Go to your bot</Link>
        </div>
        <LessonList done={done} />
      </section>
    </main>
  );
}
