import Link from "next/link";
import { LESSONS } from "@/lib/lessons";

/** Lessons / Build switcher in the top bar. */
export function NavLinks({ current, done }: { current: "learn" | "build"; done: number }) {
  const link = (href: string, label: string, here: boolean) => (
    <Link
      href={href} aria-current={here ? "page" : undefined}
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
      {link("/learn", `Lessons ${done}/${LESSONS.length}`, current === "learn")}
      {link("/build", "Build", current === "build")}
    </nav>
  );
}
