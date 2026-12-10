import Link from "next/link";
import { lessonsFor } from "@/lib/lessons";

/** Lessons / Build switcher in the top bar, plus the snack picker with v2 on. */
export function NavLinks({ current, done, v2 }: { current: "learn" | "build" | "snack"; done: number; v2: boolean }) {
  const link = (href: string, label: string, here: boolean) => (
    <Link
      href={href} className="navlink" aria-current={here ? "page" : undefined}
      style={{
        padding: "8px 14px", border: "2px solid var(--ink)", borderRadius: 999, textDecoration: "none", fontWeight: 700, fontSize: 14,
        color: here ? "#fff" : "var(--ink)", background: here ? "var(--blue)" : "#fff", boxShadow: here ? "var(--shadow-sm)" : "none",
      }}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Main" style={{ display: "flex", gap: 8 }}>
      {link("/learn", `Lessons ${done}/${lessonsFor(v2).length}`, current === "learn")}
      {link("/build", "Build", current === "build")}
      {v2 && link("/snack", "Your snack", current === "snack")}
    </nav>
  );
}
