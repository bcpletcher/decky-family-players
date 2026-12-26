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

## Verification performed for 1.1.1

On a Steam Deck running SteamOS 3.9.8, installed the ZIP using Decky and verified both local nicknames, the active profile picture, the native chooser and returning to the same account. Checked the header before and after focus changes with all CSS Loader themes off and with Float, its Banner preset and a custom palette. Navigation events exercised Right to Search, Left to the switcher and Down to the previous game. No actual account change was performed in this run.

Separate browser checks used synthetic profiles and three representative layouts at four widths. SteamOS channel coverage, physical controller testing and independent community review remain open.

## Verification performed for 1.2.0

Installed through Decky in Gaming Mode. Tested the profile button, the two-player panel, focus on the other player, cancellation and the return to content. Verified the panel position with Float and with all CSS Loader themes off. A real switch to the second account reloaded the plugin with the new player shown and the other profile selectable. Opening Steam’s account chooser directly kept the Add Account link and startup checkbox visible. The test used two remembered accounts. Additional account counts, PIN workflows and independent channel checks remain open.
