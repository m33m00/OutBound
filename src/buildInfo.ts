/**
 * Which design round this build is (round 184). Shown in Settings > About, so John can tell which
 * update his Expo Go loaded. Bump it with each round.
 */
export const DESIGN_ROUND = 225;

/**
 * Which commit this build came from (John, 2026-12-10: so he and Jayden can tell at a glance whether
 * they're looking at the same version). The "Publish to Expo Go" action sets these when it publishes;
 * a local `npx expo start` leaves them empty. Expo only bakes an EXPO_PUBLIC_* value in where the code
 * reads it by its full name, so keep each one spelled out.
 */
export const BUILD_COMMIT: string = process.env.EXPO_PUBLIC_BUILD_COMMIT ?? '';
export const BUILD_BRANCH: string = process.env.EXPO_PUBLIC_BUILD_BRANCH ?? '';

/** The short build code shown on Home: the commit's first 7 characters, or "dev" for a local run. */
export function buildCode(commit: string = BUILD_COMMIT): string {
  const c = commit.trim();
  return c ? c.slice(0, 7) : 'dev';
}
