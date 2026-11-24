import { hashSeed } from "./rng";

/**
 * Stamped on the final's result. Bump it whenever the engine or ConfigBot changes how a hand plays,
 * so an old result is never mistaken for one the current code would reproduce.
 */
export const ENGINE_VERSION = "2026.11.24-1";

/** A short fingerprint of a config, so a re-run of the final can show it used the same bots. */
export const configHash = (config: unknown) => hashSeed(JSON.stringify(config));
