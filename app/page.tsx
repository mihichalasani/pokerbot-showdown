import Link from "next/link";
import { redirect } from "next/navigation";
import { JoinForm } from "@/components/JoinForm";
import { RobotFace } from "@/components/RobotFace";
import { SnackSprite } from "@/components/snack/SnackSprite";
import { LOOK_COLORS } from "@/components/snack/snackLook";
import { currentTeam } from "@/lib/server/auth";
import { v2Enabled } from "@/lib/server/v2";

// Logged-in teams go straight to their bot (the lessons are optional). Everyone else gets the join code form.
export default async function Home() {
  if (await currentTeam()) redirect("/build");
  const v2 = v2Enabled();
  const page = (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "64px 16px", display: "grid", gap: 24 }}>
      <div className="panel" style={{ padding: 32, display: "grid", gap: 18, justifyItems: "start" }}>
        {v2 ? <SnackParade /> : <RobotFace color="var(--blue)" size={64} />}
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
  // v2 wraps the same page in the Snack Squad arcade look; v1 is unchanged.
  return v2 ? <div className="arcade">{page}</div> : page;
}

const PARADE_SIZE = 4;

/** A few of the Snack Squad, in place of the robot, so teams see the cast before they join. */
function SnackParade() {
  return (
    <div aria-hidden style={{ display: "flex", gap: 14 }}>
      {LOOK_COLORS.slice(0, PARADE_SIZE).map((color) => <SnackSprite key={color} color={color} pixel={3} label="" />)}
    </div>
  );
}
