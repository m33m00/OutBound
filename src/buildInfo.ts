/**
 * Which design round this build is (round 184). Shown in Settings > About, so John can tell which
 * update his Expo Go loaded. Bump it with each round.
 */
export const DESIGN_ROUND = 225;

/**
 * The version John and Jayden compare (John, 2026-12-10: "more like v0.01", not a commit code). The
 * "Publish to Expo Go" action counts up by one every time it publishes an update, on main or any branch,
 * and passes that count in here, so two phones showing the same version have the same update. A local
 * `npx expo start` has no count. Expo only bakes an EXPO_PUBLIC_* value in where the code reads it by its
 * full name, so keep each one spelled out.
 */
export const BUILD_NUMBER: string = process.env.EXPO_PUBLIC_BUILD_NUMBER ?? '';
export const BUILD_BRANCH: string = process.env.EXPO_PUBLIC_BUILD_BRANCH ?? '';

/** "v0.01", "v0.02" ... "v0.10" ... "v0.100" for a published update; "dev" for a local run. */
export function versionLabel(count: string = BUILD_NUMBER): string {
  const n = Number.parseInt(count.trim(), 10);
  if (!Number.isFinite(n) || n < 1) return 'dev';
  return `v0.${String(n).padStart(2, '0')}`;
}
