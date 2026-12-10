// The v2 switch (Jerome, Dec 10): an environment variable, off unless set to exactly "true".
// Flipping it on Vercel means a redeploy, so nobody can change the game by accident mid-event.
// The backup laptop reads it from .env.production.local like the other settings.

export const V2_SWITCH = "V2_ENABLED";

type Env = Record<string, string | undefined>;

export function v2Enabled(env: Env = process.env): boolean {
  return env[V2_SWITCH] === "true";
}
