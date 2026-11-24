import Link from "next/link";
import { type Feature, FEATURE_NAMES, lessonFor } from "@/lib/lessons";

/** Shows a setting greyed out with a link to the lesson that unlocks it, until that lesson is done. */
export function Gate({ feature, unlocked, center = false, children }: { feature: Feature; unlocked: Set<Feature>; center?: boolean; children: React.ReactNode }) {
  if (unlocked.has(feature)) return <>{children}</>;
  const n = lessonFor(feature);
  return (
    <div style={{ position: "relative" }}>
      <div inert style={{ opacity: 0.35, filter: "grayscale(0.7)" }}>{children}</div>
      <Link
        href={`/learn/${n}`} aria-label={`${FEATURE_NAMES[feature]} is locked. Lesson ${n} unlocks it.`}
        style={{
          position: "absolute", ...(center ? { left: "50%", top: "50%", transform: "translate(-50%, -50%)" } : { right: 4, top: 0 }),
          display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", background: "var(--sun)", color: "var(--ink)",
          border: "2px solid var(--ink)", borderRadius: 999, boxShadow: "var(--shadow-sm)", fontWeight: 800, fontSize: 13, textDecoration: "none", whiteSpace: "nowrap",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
        Lesson {n} unlocks this
      </Link>
    </div>
  );
}
