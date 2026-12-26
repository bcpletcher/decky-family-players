import { useEffect } from "react";
import type { Player } from "./players";
import { findSP } from "@decky/ui";
import { createPortal } from "react-dom";

// Steam supplies the only actionable controls. No overlays over PIN or
// confirmation prompts. Restrict styling to Steam's native avatar lists.
export function PickerNames({ players }: { players: Player[] }) {
  const doc = (findSP() || window).document;
  const current = players.find((x) => x.current);
  useEffect(() => {
    if (players.length < 2) return;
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
      const first = cards[0].getBoundingClientRect();
      const root = list.getBoundingClientRect();
      list.style.setProperty("--fp-start", first.left - root.left - 128 + "px");
    }
    function clear() {
      for (const el of owned) {
        delete el.dataset.fpNickname;
        delete el.dataset.fpPlaying;
        el.style.removeProperty("--fp-avatar");
        el.style.removeProperty("--fp-start");
      }
      owned.clear();
    }
    const scan = () => {
      clear();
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
  `}</style>,
    doc.head,
  );
}
