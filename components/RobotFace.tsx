/** A bot's face. Every team gets a color, so the room can follow its bot on the projector. */
export function RobotFace({ color, size = 44 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
      <line x1="22" y1="3" x2="22" y2="10" stroke="var(--ink)" strokeWidth="3" />
      <circle cx="22" cy="4" r="3.5" fill="var(--tomato)" stroke="var(--ink)" strokeWidth="2" />
      <rect x="5" y="10" width="34" height="28" rx="9" fill={color} stroke="var(--ink)" strokeWidth="3" />
      <circle cx="16" cy="22" r="4.5" fill="#fff" />
      <circle cx="28" cy="22" r="4.5" fill="#fff" />
      <circle cx="17" cy="23" r="2" fill="var(--ink)" />
      <circle cx="29" cy="23" r="2" fill="var(--ink)" />
      <path d="M16 31 q6 4 12 0" fill="none" stroke="var(--sun)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
