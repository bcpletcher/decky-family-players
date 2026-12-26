export interface Player {
  id: string;
  display: string;
  alias: string;
  avatar: string;
  current: boolean;
}

type SteamProfile = {
  accountName: string;
  personaName: string;
  avatarUrl: string;
};

// Account names are stable across avatar and public name changes. Never send
// Steam's login list, account names or avatar data to the Python backend.
async function localKey(account: string): Promise<string> {
  const input = new TextEncoder().encode(
    "family-players:v1:" + account.toLowerCase(),
  );
  const hash = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

export async function resolvePlayers(
  profiles: SteamProfile[],
  current: string,
  saved: Record<string, string>,
) {
  const rows = profiles.filter((p) => p.accountName);
  return Promise.all(
    rows.map(async (profile) => {
      const id = await localKey(profile.accountName);
      return {
        id,
        display: profile.personaName || "Steam player",
        alias: saved[id] || "",
        avatar:
          /^(data:image\/(png|jpeg|webp);base64,|\/avatarcache\/[a-z0-9_-]+\.(?:png|jpg|jpeg|webp)$|https?:|steam:|file:|blob:)/i.test(
            profile.avatarUrl,
          )
            ? profile.avatarUrl
            : "",
        current: profile.accountName.toLowerCase() === current.toLowerCase(),
      };
    }),
  );
}

export function validate(players: Player[], edits: Record<string, string>) {
  const seen = new Set<string>();
  for (const player of players) {
    const name = (edits[player.id] ?? "").trim();
    if (
      name &&
      (!/^[\p{L}\p{N} .'-]{1,20}$/u.test(name) || !/[\p{L}\p{N}]/u.test(name))
    )
      return "Use up to 20 letters, numbers, spaces, periods, apostrophes or hyphens.";
    const display = (name || player.display).toLowerCase();
    if (seen.has(display))
      return "Give each player a different name so it’s easy to tell them apart.";
    seen.add(display);
  }
  return "";
}
