import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LessonList } from "@/components/learn/LessonList";
import { NavLinks } from "@/components/NavLinks";
import { TopBar } from "@/components/TopBar";
import { lessonsFor } from "@/lib/lessons";
import { currentTeam } from "@/lib/server/auth";
import { getProgress } from "@/lib/server/progress";
import { getSnack } from "@/lib/server/snacks";
import { v2Enabled } from "@/lib/server/v2";

export const metadata: Metadata = { title: "Lessons · Pokerbot Showdown" };

const COUNT_WORDS: Record<number, string> = { 6: "six", 8: "eight" };

export default async function Lessons() {
  const team = await currentTeam();
  if (!team) redirect("/");
  const done = await getProgress(team.id);
  const v2 = v2Enabled();
  const lessons = lessonsFor(v2);
  const next = lessons.find((lesson) => !done.includes(lesson.n));
  const snack = v2 ? await getSnack(team.id) : undefined; // v2: the arcade look, with the team's snack
  return (
    <div className={v2 ? "arcade" : undefined}>
    <main className="page">
      <TopBar team={team} snack={snack}><NavLinks current="learn" done={done.length} v2={v2} /></TopBar>
      <section className="panel" style={{ padding: "24px 26px", display: "grid", gap: 16, maxWidth: 760 }}>
        <h1 style={{ fontSize: 36 }}>Lessons</h1>
        <p style={{ margin: 0 }}>
          New to poker? These {COUNT_WORDS[lessons.length]} short lessons explain everything the builder asks you, about 20 minutes in all,
          each with a quick check at the end. They&apos;re optional: if you already know poker, go straight to
          your bot.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {next && <Link href={`/learn/${next.n}`} className="btn btn-primary" style={{ textDecoration: "none" }}>{done.length ? "Continue" : "Start"}: {next.title}</Link>}
          <Link href="/build" className="btn" style={{ textDecoration: "none" }}>Go to your bot</Link>
        </div>
        <LessonList done={done} v2={v2} />
      </section>
    </main>
    </div>
  );
}
