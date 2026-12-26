import { callable } from "@decky/api";
import { findSP } from "@decky/ui";
import { useEffect, useState } from "react";
import { resolvePlayers, type Player } from "./players";

const read = callable<[], Record<string, string>>("nicknames");
const save = callable<[Record<string, string>], boolean>("save_nicknames");
const updated = "family-players-labels-updated";

type KnownUser = Awaited<
  ReturnType<typeof SteamClient.User.GetLoginUsers>
>[number];
type LocalStore = {
  currentUser?: KnownUser;
  accountName?: string;
  GetLoginUsers?: () => KnownUser[];
};

export async function saveNames(values: Record<string, string>) {
  if (!(await save(values))) return false;
  window.dispatchEvent(new Event(updated));
  return true;
}

async function players() {
  // Decky runs in Steam’s shared context. The Gaming Mode header lives
  // in a separate window which may not expose the login store.
  type SteamWindow = Window & { loginStore?: LocalStore };
  const store =
    (window as SteamWindow).loginStore ??
    (findSP() as SteamWindow | undefined)?.loginStore;
  const accounts = await SteamClient.User.GetLoginUsers().catch(
    () => store?.GetLoginUsers?.() || [],
  );
  const active = store?.currentUser?.accountName || store?.accountName || "";
  return resolvePlayers(accounts, active, await read());
}

export function usePlayers() {
  const [state, setState] = useState<Player[]>();
  useEffect(() => {
    let live = true,
      request = 0;
    const refresh = async () => {
      const token = ++request;
      try {
        const list = await players();
        if (live && token === request) setState(list);
      } catch {
        if (live && token === request) setState([]);
      }
    };
    void refresh();
    const sub = SteamClient.User.RegisterForLoginStateChange?.(() => {
      void refresh();
    });
    const timer = window.setTimeout(refresh, 3000);
    window.addEventListener(updated, refresh);
    return () => {
      live = false;
      sub?.unregister?.();
      window.clearTimeout(timer);
      window.removeEventListener(updated, refresh);
    };
  }, []);
  return state;
}
