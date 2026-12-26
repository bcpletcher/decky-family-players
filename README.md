# Family Players

Switch between the Steam accounts remembered on a shared Steam Deck. The profile button (avatar, name and chevron) appears beside the Gaming Mode navigation controls. Steam opens its own account chooser, including any sign-in and PIN checks.

![Family Players preview with sample profiles](assets/store.png)

## Install

1. Install [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) and download the **FamilyPlayers-v1.2.0.zip** asset from [Releases](https://github.com/bcpletcher/decky-family-players/releases). Leave it zipped. GitHub’s automatic source archives are for developers.
2. In Gaming Mode, open **… → Decky → Settings** and enable Developer Mode. In the Developer page choose **Install Plugin from ZIP** and select the downloaded archive. You can turn Developer Mode off afterward.
3. Remember at least two accounts in Steam. Open **… → Decky → Family Players**, enter optional nicknames, and choose **Save on this Deck**. Clear a field and save to restore that Steam display name.

No theme or CSS Loader is required. On a wide header the button takes a slot before Search. With a floating status bar it sits opposite the status controls. It shrinks when space is tight. Themes that replace or hide Steam's header may also hide the switcher.

## Switch players

Save and close the running game. Choose **Switch Player** in the upper left. Right moves to Search, Left from Search returns to the switcher, and Down returns to the previous game or page control. Steam handles the actual switch. If the header is missing, use Steam’s **Power → Change Account**.

The plugin uses Steam’s remembered profiles and pictures. It uses each Steam display name by default. On supported chooser layouts it labels recognized profiles and shows the active player for reference when Steam lists only the other players. If an avatar and name are ambiguous, check Steam’s original details before switching. UI changes in Steam can affect this integration.

With two remembered players, opening the picker from the profile button opens a compact panel below the profile button. It slides in from the left and respects reduced motion. The current picture is a reference. Choose the other picture to switch, or press B to go back. Steam’s Power menu still opens the full account chooser with Add Account and the startup preference. The compact layout applies only when the plugin recognizes Steam’s two-player dialog. Sign-in, PIN and confirmation screens remain native.

## What stays on the Deck

Nicknames are shared locally across the Deck’s players. The settings file `nicknames.json` contains the names you enter and SHA-256 identifiers derived locally from normalized login names. Signing out of an account hides it from the list and retains its nickname if it returns. Clear a nickname before removing an account to delete that preference.

Steam manages account access, public profiles, game saves and parental controls. This plugin reads the remembered users through Steam’s UI, opens `steam://changeuser` and saves preferences through Decky’s unprivileged Python backend. It has no account service or analytics. The preview uses fictional profiles.

## Build and review

With Node.js 22, pnpm 10 and Python 3.11 or later, run:

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm package
```

The installer and SHA256SUMS are in `out/`. Verify the checksum from that directory with `sha256sum -c SHA256SUMS`. The release includes code from @decky/api 1.2.0, built from [loader-api](https://github.com/SteamDeckHomebrew/loader-api) under LGPL-2.1. Its license is in LICENSE.decky-api. Rebuild with a compatible replacement by changing the dependency in package.json and regenerating the lockfile.

See the review notes in the source repository [REVIEW.md](https://github.com/bcpletcher/decky-family-players/blob/main/REVIEW.md) for the test plan and current Decky Store eligibility.
