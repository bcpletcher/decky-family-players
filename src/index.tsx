import { definePlugin, routerHook, toaster } from "@decky/api";
import {
  Focusable,
  PanelSection,
  PanelSectionRow,
  ButtonItem,
  TextField,
  Router,
  findSP,
  getGamepadNavigationTrees,
} from "@decky/ui";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";

import { PickerNames, requestPicker } from "./PickerNames";
import { usePlayers, saveNames } from "./usePlayers";
import { validate } from "./players";
function Arrows() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4" />
    </svg>
  );
}

function openChooser() {
  if (Router.MainRunningApp) {
    toaster.toast({
      title: "Save and quit first",
      body: "Close the game before switching players.",
    });
    return;
  }
  requestPicker();
}

// Treat the whole top row as a single stop above the content. Remember the
// last nav node in the page, not the header, a popup or an old page.
function wireHeader(header: HTMLElement, doc: Document) {
  let previous: HTMLElement | null = null;
  let page = doc.location.pathname;
  const navigation = () =>
    getGamepadNavigationTrees()
      ?.find((t: any) => t.m_ID === "GamepadUI_Full_Root")
      ?.GetLastFocusedNode?.();
  const onPage = (n: HTMLElement | null): n is HTMLElement => {
    if (
      !n?.isConnected ||
      header.contains(n) ||
      n === doc.body ||
      n.closest('[role="dialog"],[role="menu"],[role="alertdialog"]')
    )
      return false;
    const r = n.getBoundingClientRect();
    return (
      r.width > 0 &&
      r.height > 0 &&
      r.bottom > header.getBoundingClientRect().bottom
    );
  };
  function remember(e?: Event) {
    if (page !== doc.location.pathname) {
      page = doc.location.pathname;
      previous = null;
    }
    const el = (e?.target || navigation()?.Element) as HTMLElement | null;
    if (onPage(el)) previous = el;
  }
  function focus(el: HTMLElement | null) {
    if (!el?.isConnected || !el.getClientRects().length) return false;
    el.dispatchEvent(
      new (doc.defaultView as any).CustomEvent("vgp_requestfocus", {
        bubbles: true,
        cancelable: true,
        detail: { button: 0, source: 0, is_repeat: false },
      }),
    );
    if (doc.activeElement !== el) el.focus({ preventScroll: true });
    return true;
  }
  function direction(e: any) {
    const key = e.detail?.button;
    const pill = doc.getElementById("family-switch");
    if (!pill || !header.contains(e.target) || !pill.getClientRects().length)
      return;
    const onPill = pill.contains(e.target);
    const search =
      header.querySelector<HTMLElement>('input[type="search"]') ||
      header.querySelector<HTMLElement>(
        '.searchbar_SearchAndTitleContainer.Focusable, .searchbar_SearchAndTitleContainer [tabindex], .b2KPbm3TAf0-.Focusable, .b2KPbm3TAf0-[tabindex], [role="search"], .b2KPbm3TAf0- [tabindex]',
      );
    let dest: HTMLElement | null = null;
    if (key === 10 || (key === 2 && onPill)) {
      if (page === doc.location.pathname && onPage(previous)) dest = previous;
    } else if (key === 12 && onPill) dest = search;
    else if (key === 11 && search?.contains(e.target)) dest = pill;
    else if (onPill && (key === 9 || key === 11)) dest = pill;
    if (dest && focus(dest)) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }
  remember();
  doc.addEventListener("vgp_onfocus", remember, true);
  doc.addEventListener("focusin", remember, true);
  header.addEventListener("vgp_onbuttondown", direction, true);
  return () => {
    doc.removeEventListener("vgp_onfocus", remember, true);
    doc.removeEventListener("focusin", remember, true);
    header.removeEventListener("vgp_onbuttondown", direction, true);
  };
}

function HomeControl() {
  const players = usePlayers();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!players || players.length < 2) return;
    let frame = 0;
    const sp = findSP() || window;
    const doc = sp.document;
    const update = () => {
      frame = 0;
      const header = doc.getElementById("header");
      setAnchor(header);
    };
    const refresh = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new MutationObserver(refresh);
    observer.observe(doc.body, { childList: true, subtree: true });

    update();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [players]);
  useEffect(() => {
    if (!anchor || !players || players.length < 2) return;
    const doc = anchor.ownerDocument;
    const pill = doc.getElementById("family-switch");
    const view = doc.defaultView;
    if (!pill || !view) return;
    const search = anchor.querySelector<HTMLElement>(
      '.searchbar_SearchAndTitleContainer, [role="search"], input[type="search"], .b2KPbm3TAf0-',
    );
    const align = () => {
      const rect = anchor.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const layout = view.getComputedStyle(anchor);
      const inset = Math.max(10, Math.min(32, view.innerWidth - rect.right));
      // Full-width headers can reserve a real slot before Search. A floating
      // status bar leaves room for the switcher outside its left edge.
      // Steam's focus handling replaces the button's class list. Keep layout
      // state in data attributes so returning to content preserves spacing.
      const separate =
        rect.left >= inset + 152 && layout.overflowX === "visible";
      pill.toggleAttribute("data-fp-inline", !separate);
      pill.style.setProperty("--fp-inset", inset + "px");
      const space = separate ? rect.left - inset - 8 : view.innerWidth * 0.36;
      pill.toggleAttribute(
        "data-fp-compact",
        space <
          100 +
            Math.min(
              view.innerWidth * 0.18,
              (pill.querySelector(".fp-player")?.textContent?.length ?? 0) * 9,
            ),
      );
      pill.toggleAttribute("data-fp-small", space < 99);
      if (
        !separate &&
        search?.isConnected &&
        search.getBoundingClientRect().width > 0 &&
        search.getBoundingClientRect().left <
          pill.getBoundingClientRect().right - 1
      ) {
        pill.toggleAttribute("data-fp-compact", true);
        pill.toggleAttribute("data-fp-small", true);
      }
    };
    const size = new view.ResizeObserver(align);
    size.observe(anchor);
    if (search) size.observe(search);
    view.addEventListener("resize", align);
    align();
    const unwire = wireHeader(anchor, doc);
    return () => {
      unwire();
      size.disconnect();
      view.removeEventListener("resize", align);
    };
  }, [anchor, players]);
  if (!players || players.length < 2) return null;
  const player = players.find((p) => p.current);
  return (
    <>
      <PickerNames players={players} />
      {anchor &&
        createPortal(
          <>
            <style>{`
      #family-switch {
        display:flex; align-items:center; justify-content:center;
        box-sizing:border-box; position:absolute; left:calc(100% - 100vw + 2 * var(--fp-inset,12px)); top:0px; width:max-content; min-width:max-content;
        height:100%; margin:0; border:none; padding:0 13px; gap:7px; color:var(--float-fg,#f2f6fa);
        font-size:13px; font-weight:600; line-height:1; white-space:nowrap;
        border-radius:999px; background:var(--float-glass-pill,rgba(24,36,49,.92));
        backdrop-filter:blur(var(--float-blur,16px)); cursor:pointer;
        box-shadow:inset 0 0 0 1px var(--float-stroke,#ffffff24); pointer-events:auto; z-index:28;
      }
      #family-switch[data-fp-inline] {position:relative; left:auto; order:-100; flex:0 0 auto; align-self:center; height:min(100%,36px); margin:0 auto 0 12px; transform:translateX(-4px);}
      #family-switch[data-fp-compact] .fp-player, #family-switch[data-fp-small] span {display:none}
      #family-switch[data-fp-small] {padding:0 9px}
      #family-switch[data-fp-small] img {margin:0}
      #family-switch img { border-radius:50%; width:22px; height:22px; margin-left:-8px }
      #family-switch .fp-player {overflow:hidden; text-overflow:ellipsis; max-width:18vw}
      #family-switch:is(:hover,:focus,.gpfocus,.family-active) { background:var(--float-focus,#e7f5ff)!important; color:var(--float-focus-fg,#162435) !important }
      `}</style>
            <Focusable
              id="family-switch"
              role="button"
              aria-label="Switch Player"
              onActivate={openChooser}
              onOKActionDescription="Switch Player"
              focusClassName="family-active"
              noFocusRing
            >
              {player && (
                <>
                  {player.avatar && <img src={player.avatar} alt="" />}
                  <span className="fp-player">
                    {player.alias || player.display}
                  </span>
                </>
              )}
              {player ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                >
                  <path
                    d="m4 6 4 4 4-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <>
                  <Arrows />
                  <span>Switch Player</span>
                </>
              )}
            </Focusable>
          </>,
          anchor,
        )}
    </>
  );
}

function FamilyPanel() {
  const players = usePlayers();
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  if (!players?.length)
    return (
      <PanelSection title="Players">
        <PanelSectionRow>
          {players ? "No remembered players found." : "Reading Steam profiles…"}
        </PanelSectionRow>
      </PanelSection>
    );
  const save = async () => {
    const values = Object.fromEntries(
      players.map((p) => [p.id, (edits[p.id] ?? p.alias).trim()]),
    );
    const problem = validate(players, values);
    if (problem) {
      setMessage(problem);
      return;
    }
    setSaving(true);
    try {
      const ok = await saveNames(values);
      setMessage(
        ok ? "Saved on this Deck." : "Couldn’t save names. Check your entries.",
      );
    } catch {
      setMessage("Couldn’t write settings. Try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <PanelSection title="Players on this Deck">
      <PanelSectionRow>
        Leave a nickname blank to use the Steam name.
      </PanelSectionRow>
      {players.map((p) => (
        <PanelSectionRow key={p.id}>
          <TextField
            label={
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {p.avatar && (
                  <img
                    src={p.avatar}
                    width="28"
                    height="28"
                    style={{ borderRadius: "50%" }}
                    alt=""
                  />
                )}
                {p.display}
                {p.current ? " · Playing now" : ""}
              </div>
            }
            value={edits[p.id] ?? p.alias}
            onChange={(e) => {
              const name = e.target.value;
              setEdits((old) => ({ ...old, [p.id]: name }));
              setMessage("");
            }}
          />
        </PanelSectionRow>
      ))}
      <PanelSectionRow>
        <ButtonItem layout="below" disabled={saving} onClick={save}>
          Save on this Deck
        </ButtonItem>
      </PanelSectionRow>
      {message && (
        <PanelSectionRow>
          <span role="status">{message}</span>
        </PanelSectionRow>
      )}
    </PanelSection>
  );
}
export default definePlugin(() => {
  routerHook.addGlobalComponent("FamilyPlayerButton", HomeControl);
  return {
    name: "Family Players",
    titleView: <div>Family Players</div>,
    icon: <Arrows />,
    content: <FamilyPanel />,
    onDismount: () => routerHook.removeGlobalComponent("FamilyPlayerButton"),
  };
});
