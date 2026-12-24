# Access Keys

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/mnaoumov) [![GitHub release](https://img.shields.io/github/v/release/mnaoumov/obsidian-access-keys)](https://github.com/mnaoumov/obsidian-access-keys/releases) [![Obsidian downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%27access-keys%27%5D.downloads&label=Obsidian%20downloads)](https://community.obsidian.md/plugins/access-keys) [![Minimum Obsidian version](https://img.shields.io/github/manifest-json/minAppVersion/mnaoumov/obsidian-access-keys?label=Obsidian)](https://github.com/mnaoumov/obsidian-access-keys/blob/main/manifest.json) [![CI](https://img.shields.io/github/actions/workflow/status/mnaoumov/obsidian-access-keys/ci.yml?branch=main&label=CI)](https://github.com/mnaoumov/obsidian-access-keys/actions/workflows/ci.yml) [![Coverage: 100%](https://img.shields.io/badge/coverage-100%25-brightgreen)](https://github.com/mnaoumov/obsidian-access-keys)

Adds the keyboard access keys desktop dialogs have always had: hold `Alt` and press a control's letter.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-access-keys/blob/HEAD/images/films/confirm-dialog.mp4"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mnaoumov/obsidian-access-keys/HEAD/images/films/confirm-dialog.png"><img src="images/films/confirm-dialog.gif" alt="A delete dialog opens over a note, holding Alt shows the letter C on Cancel and D on Delete, and Alt+C answers Cancel with no mouse" width="600"></picture></a>

<!-- markdownlint-enable MD033 -->

- Every button, toggle, dropdown and field in reach shows a letter while `Alt` (`Ctrl+Option` on macOS) is held.
- `Alt` and the letter use the control, with no mouse and no run of `Tab` presses.
- Works in modals (Settings included), in menus, and in the focused pane, sidebar or popover.
- Letters come from each control's label the Windows way, so a dialog gets the same letters every time, on any keyboard layout.
- A hotkey you bound to the same keys always wins.

## Quick start

1. Install the plugin from [the official Community Plugins repository](https://community.obsidian.md/plugins/access-keys) and enable it.
2. Open any dialog, such as **Settings**, and hold `Alt`: each control shows its letter.
3. Press `Alt` and a letter to press that button, flip that toggle or focus that field.

The documentation is an interactive demo vault, with buttons that open a form, a menu and the settings for you to try. You can open it by:

1. [Browsing it online](https://mnaoumov.dev/obsidian-access-keys/), with nothing installed.
2. Running the `Access Keys: Open demo vault` command, on desktop.
3. Downloading `access-keys-demo-vault.zip` from the [Releases](https://github.com/mnaoumov/obsidian-access-keys/releases).

## Feature tour

### Modals

A modal is where access keys help most: a dialog full of controls you would otherwise reach with the mouse or a long run of `Tab` presses. A button is pressed, a toggle flips, a dropdown opens its list, and a text field or slider gets the focus. Obsidian turns your hotkeys off while a modal is open, so the `Alt` letters are always free there.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-access-keys/blob/HEAD/images/screenshots/screenshot-desktop-1.png"><img src="images/screenshots/screenshot-desktop-1.png" alt="Alt held in Settings: each toggle and field of the plugin's tab shows its letter" width="600"></a>

<!-- markdownlint-enable MD033 -->

More: [Modals](https://mnaoumov.dev/obsidian-access-keys/guides/modals/)

### Menus

An open menu, such as a file's right-click menu, gets a letter on each item, and `Alt` with the letter chooses it. The arrow keys, `Enter` and `Escape` keep working beside them.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-access-keys/blob/HEAD/images/screenshots/screenshot-desktop-2.png"><img src="images/screenshots/screenshot-desktop-2.png" alt="Alt held over a file menu: each item shows the letter that chooses it" width="600"></a>

<!-- markdownlint-enable MD033 -->

More: [Menus](https://mnaoumov.dev/obsidian-access-keys/guides/menus/)

### Workspace

With no modal or menu open, access keys reach the controls of the focused pane, sidebar or popover. A key bound to a hotkey is never given to a control, so every hotkey keeps working as before.

More: [Workspace](https://mnaoumov.dev/obsidian-access-keys/guides/workspace/)

### How letters are chosen

Each control takes its author's `accesskey` attribute, else the first free letter of its label, a later word's first letter, any letter, then a digit. Letters are read from the key's position, so they work with any keyboard layout, and a dialog gets the same letters every time it opens, while a control covered by a notice or hidden by its style gets none. A letter whose control is scrolled out of view only scrolls it into view, with a notice, so nothing changes unseen; the same letter again acts on it.

More: [How letters are chosen](https://mnaoumov.dev/obsidian-access-keys/guides/how-letters-are-chosen/)

### Settings

Turn access keys on or off for modals, menus and the workspace, hide the hints while keeping the keys, reserve letters no control may take, and choose whether a lone `Alt` after the hints opens the native menu bar. Changes apply live, with no reload.

More: [Settings](https://mnaoumov.dev/obsidian-access-keys/guides/settings/)

## Documentation

- [Documentation](https://mnaoumov.dev/obsidian-access-keys/): the demo vault as a website, one guide per feature.
- [Settings](https://mnaoumov.dev/obsidian-access-keys/guides/settings/): every setting, by the key it is stored under.
- [For plugin authors](https://mnaoumov.dev/obsidian-access-keys/guides/how-letters-are-chosen/#for-plugin-authors): fix a control's letter with the `accesskey` attribute.
- [Debugging](https://mnaoumov.dev/obsidian-lib/guides/debugging/): debug messages for this plugin (id: `access-keys`) are hidden by default.
- [Changelog](https://github.com/mnaoumov/obsidian-access-keys/blob/HEAD/CHANGELOG.md)
- [Contributing](https://github.com/mnaoumov/obsidian-access-keys/blob/HEAD/CONTRIBUTING.md): setup, and `npm run check`, which runs the release checks and reproduces the Community directory scanner's findings locally.
- [Beta versions](https://github.com/mnaoumov/obsidian-access-keys/releases): install the latest beta with [BRAT](https://community.obsidian.md/plugins/obsidian42-brat), by clicking [Install via BRAT](https://intradeus.github.io/http-protocol-redirector?r=obsidian://brat?plugin=https://github.com/mnaoumov/obsidian-access-keys).

## See also

[My other Obsidian resources](https://mnaoumov.dev/obsidian/)

| Plugin | Features | How `Access Keys` differs |
| --- | --- | --- |
| [Click Hint](https://community.obsidian.md/plugins/click-hint) | Hint labels on clickable elements after a trigger hotkey | Different approach: stable mnemonic letters from each label, no trigger key; reaches toggles, dropdowns and fields in modals and Settings |
| [Modal Keys Remapper](https://community.obsidian.md/plugins/modal-keys-remapper) | Remaps the up and down keys in suggest modals and suggestion lists | Different goal: acts on a dialog's controls, not on moving through a list |
| [Vim Layer](https://community.obsidian.md/plugins/vim-layer) | Vim keys outside the editor; leader menu; link hints in Reading view | Different approach: no modes or hint trigger; covers modal and settings controls |
| [Vimflow](https://community.obsidian.md/plugins/vimflow) | Vimium-style keys, scrolling and link hints in notes and the workspace | Complements it: Vimflow leaves inputs, menus and dialogs to their normal keys, which is where this plugin acts |
| [Vimium](https://community.obsidian.md/plugins/vimium) | Vim-style keyboard hints to interact with elements | Different approach: stable `Alt` letters per control rather than hints after a trigger |
| [Vimium+](https://community.obsidian.md/plugins/vimium-plus) | Click hints, scrolling, tab switching | Different approach: stable `Alt` letters per control; reaches modal and settings controls |
| [Vimium++](https://community.obsidian.md/plugins/vimium-plus-plus) | Click hints on UI elements, plus quality-of-life features | Different approach: stable `Alt` letters per control rather than hints after a trigger |

Last searched for similar plugins on 2026-11-30.

## Support

<!-- markdownlint-disable MD033 -->

<a href="https://www.buymeacoffee.com/mnaoumov" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="60" width="217"></a>

<!-- markdownlint-enable MD033 -->

### Filing an issue (for AI agents and humans)

Open issues through the [issue forms](https://github.com/mnaoumov/obsidian-access-keys/issues/new/choose), not as blank issues.

To report a bug from inside Obsidian, run the `Access Keys: Report a bug` command. It opens the bug form with the plugin version, the Obsidian version and your operating system already filled in. `Access Keys: Request a feature` opens the feature request form with the plugin version filled in, and `Access Keys: Start a discussion` opens a new question in the repository's Discussions.

Filing from the CLI or the API (`gh issue create --body`, or an AI agent filing for you) skips the form, and `gh issue create --template` cannot load an issue form. In that case, open the matching form in [`.github/ISSUE_TEMPLATE/`](https://github.com/mnaoumov/obsidian-access-keys/tree/HEAD/.github/ISSUE_TEMPLATE), copy every field as a `### <label>` heading in the form's order, and fill in each one. Always state the plugin version, the Obsidian version and your operating system.

## License

© [Michael Naumov](https://github.com/mnaoumov/)
