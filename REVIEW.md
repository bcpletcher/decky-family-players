# Family Players review notes

**Independent GitHub distribution.** Generative AI wrote most of this implementation. The [Decky Store addition template](https://github.com/SteamDeckHomebrew/decky-plugin-database/blob/main/.github/PULL_REQUEST_TEMPLATE/plugin_addition.md) requires the opposite certification. This build cannot meet that requirement. No submission or store approval is claimed.

## Scope

The header shortcut opens Steam’s account chooser. Local nicknames and the read-only current player reference help distinguish accounts. The plugin never submits credentials, removes an account, selects a player automatically or changes the public Steam profile. The Python backend reads and atomically writes only its own nickname file. No privileged flags, third-party binaries, CSS Loader dependency or remote services are required.

## Verification for a release candidate

Record SteamOS channel, Steam client build, Decky version, plugin commit, enabled themes, output resolution and result. Redact personal details in any public report.

- Build from the lockfile, verify the ZIP and install it in Decky. Repeat on SteamOS Stable and Beta.
- Start with one remembered account. Add another through Steam and verify the header control appears. Save nicknames, restart, switch in both directions, and clear a nickname. Repeat with three accounts and matching avatars.
- Test with CSS Loader disabled, then a floating header and an alternate palette. Check Home, Library, game details, a hidden header, expanded Search and the quick access menu. Test controller, touchscreen and external display. Verify Left from Search, Right from the switcher and Down to content.
- Confirm a running game blocks activation. Test the native PIN prompt, cancellation, a removed profile, and account chooser accessibility. Confirm unloading removes the button and custom labels.
- Compare existing store alternatives. Collect an independent Stable or Beta report. Keep the authorship disclosure in any discussion with maintainers.

The local browser checks use synthetic profiles and representative header layouts. They do not count as hardware or community certification.
