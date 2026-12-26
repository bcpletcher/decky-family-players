import { useEffect } from "react";
import type { Player } from "./players";
import { findSP } from "@decky/ui";
import { createPortal } from "react-dom";

// Only customize a switch initiated from our button. The native startup
// chooser and the Power menu remain available for managing remembered accounts.
let requestedUntil = 0;
export function requestPicker() {
  requestedUntil = Date.now() + 5000;
  SteamClient.URL.ExecuteSteamURL("steam://changeuser");
}

// Steam supplies the only actionable controls. No overlays over PIN or
// confirmation prompts. Restrict styling to Steam's native avatar lists.
export function PickerNames({ players }: { players: Player[] }) {
  const doc = (findSP() || window).document;
  const current = players.find((x) => x.current);
  useEffect(() => {
    if (players.length < 2) return;
    let pair: HTMLElement | undefined;
    const owned = new Set<HTMLElement>();
    const unique = new Map<string, Player | null>();
    for (const p of players)
      if (p.avatar) unique.set(p.avatar, unique.has(p.avatar) ? null : p);
    function label(list: HTMLElement) {
      const cards = Array.from(
        list.querySelectorAll<HTMLElement>('[role="button"]:has(img)'),
      );
      if (
        !cards.length ||
        cards.length > players.length ||
        !list.querySelector('[role="link"]')
      )
        return;
      const shown = new Set<Player>();
      for (const card of cards) {
        const image = card.querySelector("img");
        const title = card.getAttribute("aria-labelledby");
        const nameNode = title
          ? doc.getElementById(title)
          : Array.from(
              card.querySelectorAll<HTMLElement>(
                "[id]:not([role]):not(:has(img))",
              ),
            ).find((n) => players.some((p) => p.display === n.textContent));
        if (!image || !nameNode || !card.contains(nameNode)) continue;
        const name = nameNode.textContent;
        const sameName = players.filter((x) => x.display === name);
        const p =
          unique.get(image.getAttribute("src") || "") ||
          (sameName.length === 1 ? sameName[0] : undefined);
        if (!p || shown.has(p)) continue;
        shown.add(p);
        if (p.alias) {
          nameNode.dataset.fpNickname = p.alias;
          owned.add(nameNode);
        }
      }
      // Steam deliberately omits the active user from Change Account.
      // Only show a reference card when all other players are accounted for.
      if (
        !current?.avatar ||
        shown.has(current) ||
        cards.length !== players.length - 1 ||
        shown.size !== cards.length
      )
        return;
      list.dataset.fpPlaying = current.alias || current.display;

      list.style.setProperty(
        "--fp-avatar",
        "url(" + JSON.stringify(current.avatar) + ")",
      );
      owned.add(list);
      const content = list.parentElement;
      if (
        players.length === 2 &&
        cards.length === 1 &&
        (pair === list || Date.now() < requestedUntil) &&
        list.closest(".DialogContent") &&
        content?.firstElementChild?.querySelector("h2") &&
        content.lastElementChild?.querySelector('[role="checkbox"]') &&
        list.querySelector(
          ':scope > [role="listitem"]:has([role="link"]):not(:has(img))',
        )
      ) {
        pair = list;
        requestedUntil = 0;
        list.dataset.fpPair = "";
        const dialog = list.closest<HTMLElement>(".DialogContent");
        const button = doc.getElementById("family-switch");
        const parent = dialog?.offsetParent;
        if (dialog && button && parent) {
          const rect = button.getBoundingClientRect();
          const frame = parent.getBoundingClientRect();
          dialog.style.setProperty(
            "--fp-left",
            Math.max(8, rect.left - frame.left) + "px",
          );
          dialog.style.setProperty(
            "--fp-top",
            Math.max(8, rect.bottom - frame.top + 10) + "px",
          );
          owned.add(dialog);
        }
      }
      const first = cards[0].getBoundingClientRect();
      const root = list.getBoundingClientRect();
      list.style.setProperty("--fp-start", first.left - root.left - 128 + "px");
    }
    function clear() {
      for (const el of owned) {
        delete el.dataset.fpNickname;
        delete el.dataset.fpPlaying;
        delete el.dataset.fpPair;
        el.style.removeProperty("--fp-avatar");
        el.style.removeProperty("--fp-start");
        el.style.removeProperty("--fp-left");
        el.style.removeProperty("--fp-top");
      }
      owned.clear();
    }
    const scan = () => {
      clear();
      if (!pair?.isConnected) pair = undefined;
      for (const list of doc.querySelectorAll<HTMLElement>(
        '.JP-uQ9bgt4Q-:has([role="button"] img), [role="list"][aria-labelledby]:has([role="button"] img):has([role="link"])',
      )) {
        label(list);
      }
    };
    let frame = 0;
    const m = new MutationObserver((changes) => {
      if (
        !owned.size &&
        !changes.some(
          (c) =>
            c.target instanceof doc.defaultView!.Element &&
            (c.target.closest('[role="list"], .JP-uQ9bgt4Q-') ||
              Array.from(c.addedNodes).some(
                (n) =>
                  n instanceof doc.defaultView!.Element &&
                  (n.matches('[role="list"], .JP-uQ9bgt4Q-') ||
                    n.querySelector('[role="list"], .JP-uQ9bgt4Q-')),
              )),
        )
      )
        return;
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          scan();
        });
    });
    m.observe(doc.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["src"],
    });
    scan();
    return () => {
      m.disconnect();
      cancelAnimationFrame(frame);
      clear();
    };
  }, [players, current, doc]);
  return createPortal(
    <style>{`
  [data-fp-nickname] { font-size:0!important; line-height:17px!important }
  [data-fp-nickname]::after {content:attr(data-fp-nickname);font-size:14px!important;font-weight:600;}
  [data-fp-playing] {position:relative; padding-top:22px; align-items:flex-start; gap:28px; }
  [data-fp-playing]::before {
    content:attr(data-fp-playing); text-align:center; pointer-events:none;
    padding-top:112px; flex:0 0 100px; color:var(--float-fg,#dde3ec); font-weight:600;
    font-size:13px; line-height:16px;
    background:var(--fp-avatar) center 6px / 100px 100px no-repeat;
    mask-image:radial-gradient(circle at 50% 56px,black 49px,transparent 50px),linear-gradient(transparent 107px,black 108px);
  }
  [data-fp-playing]::after, [data-fp-playing] [role="button"]::before {
    text-align:center; font-weight:600; position:absolute; width:100px; font-size:12px;
    line-height:16px; pointer-events:none;
  }
  [data-fp-playing]::after {top:0;left:var(--fp-start);content:"Playing now";color:var(--float-fg,#dde3ec)}
  [data-fp-playing] [role="button"] {position:relative}
  [data-fp-playing] [role="button"]::before {content:"Switch to";top:-22px;left:calc(50% - 50px);color:var(--float-fg,#dde3ec)}
  /* The native player button stays focusable. Keep Steam's other forms intact. */
  .DialogContent:has([data-fp-pair]) {
    position:absolute!important;
    top:var(--fp-top,10px)!important;
    left:var(--fp-left,12px)!important;
    width:min(350px,86vw)!important;
    min-width:0!important;
    margin:0!important;
    box-sizing:border-box;
    border-radius:16px!important;
    padding:20px 22px 22px!important;
    background:var(--float-glass-pill,rgba(28,39,54,.98))!important;
    box-shadow:0 10px 32px #0005,inset 0 0 0 1px var(--float-stroke,#ffffff25)!important;
    backdrop-filter:blur(var(--float-blur,18px));
    color:var(--float-fg,#eef4fa);
  }
  @keyframes fp-arrive {from {translate:-36px 0;opacity:0}to {translate:0 0;opacity:1}}
  @media (prefers-reduced-motion:no-preference) {
    .DialogContent:has([data-fp-pair]) {animation:fp-arrive .19s cubic-bezier(.2,.7,.2,1) both!important}
  }
  [data-fp-pair] {font-size:14px!important}
  [data-fp-pair] [role="button"] {border-radius:50px 50px 8px 8px}
  [data-fp-pair] [role="button"] > :has(> img) {border-radius:50%!important}
  [data-fp-pair] [data-fp-nickname]::after {font-size:14px!important}
  :has(> [data-fp-pair]) > :first-child > h2 {
    margin:0 0 15px!important; text-align:center; font-size:20px!important; line-height:26px!important;
  }
  .DialogBody:has([data-fp-pair]) {width:100%!important; min-width:0!important}
  :has(> [data-fp-pair]) > :first-child > h2 + div,
  [data-fp-pair] > [role="listitem"]:has([role="link"]):not(:has(img)),
  [data-fp-pair] + :last-child:has([role="checkbox"]) { display:none!important }
  [data-fp-pair] {justify-content:center!important; width:100%!important; flex-wrap:nowrap; overflow:visible; gap:42px!important; margin:0!important}
  [data-fp-pair]::after {left:calc(50% - 121px)}
  [data-fp-pair]::before {opacity:.74}
  [data-fp-pair] [role="button"] img {border-radius:50%}
  [data-fp-pair] [data-fp-nickname] {text-align:center}
  `}</style>,
    doc.head,
  );
}
