import Link from "next/link";
import { redirect } from "next/navigation";
import { JoinForm } from "@/components/JoinForm";
import { RobotFace } from "@/components/RobotFace";
import { currentTeam } from "@/lib/server/auth";
import { getEvent } from "@/lib/server/event";
import { getProgress } from "@/lib/server/progress";

// Logged-in teams go to the lessons until they've started them (unless the GM unlocked everything),
// then straight to their bot. Everyone else gets the join code form.
export default async function Home() {
  const team = await currentTeam();
  if (team) {
    const [done, event] = await Promise.all([getProgress(team.id), getEvent()]);
    redirect(done.length === 0 && !event.unlockAll ? "/learn" : "/build");
  }
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "64px 16px", display: "grid", gap: 24 }}>
      <div className="panel" style={{ padding: 32, display: "grid", gap: 18, justifyItems: "start" }}>
        <RobotFace color="var(--blue)" size={64} />
        <h1 style={{ fontSize: 44, lineHeight: 1.05 }}>Pokerbot Showdown</h1>
        <p style={{ margin: 0, fontSize: 18 }} className="muted">
          Build a Texas Hold&apos;em bot without writing code, test it against house bots, then watch it play the
          final on the big screen.
        </p>
        <JoinForm />
      </div>
      <p className="muted" style={{ margin: 0, textAlign: "center", fontSize: 14 }}>
        Running the event? Open the <Link href="/gm">game master page</Link>.
      </p>
    </main>
  );
}
