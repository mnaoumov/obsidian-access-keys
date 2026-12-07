# Access Keys

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/mnaoumov) [![GitHub release](https://img.shields.io/github/v/release/mnaoumov/obsidian-access-keys)](https://github.com/mnaoumov/obsidian-access-keys/releases) [![Obsidian downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%27access-keys%27%5D.downloads&label=Obsidian%20downloads)](https://community.obsidian.md/plugins/access-keys) [![Minimum Obsidian version](https://img.shields.io/github/manifest-json/minAppVersion/mnaoumov/obsidian-access-keys?label=Obsidian)](https://github.com/mnaoumov/obsidian-access-keys/blob/main/manifest.json) [![CI](https://img.shields.io/github/actions/workflow/status/mnaoumov/obsidian-access-keys/ci.yml?branch=main&label=CI)](https://github.com/mnaoumov/obsidian-access-keys/actions/workflows/ci.yml) [![Coverage: 100%](https://img.shields.io/badge/coverage-100%25-brightgreen)](https://github.com/mnaoumov/obsidian-access-keys)

Gives Obsidian the keyboard access keys desktop dialogs have always had. Hold `Alt` (`Ctrl+Option` on macOS) and every button, toggle, dropdown and field in reach shows a letter; press `Alt` and that letter to use the control, without the mouse and without tabbing through the dialog. It works in modals (Settings included), in menus, and in the focused pane, sidebar or popover, where any hotkey you bound to the same keys still wins.

Letters are chosen the Windows way, from each control's label, so a dialog gets the same letters every time it opens, and they work with any keyboard layout.

<!-- markdownlint-disable MD033 -->

<a href="https://github.com/mnaoumov/obsidian-access-keys/blob/HEAD/images/screenshots/screenshot-desktop-1.png"><img src="images/screenshots/screenshot-desktop-1.png" alt="Alt held in Settings: each toggle and field of the plugin's tab shows its letter" width="600"></a>

<details>
<summary>More screenshots</summary>

<a href="https://github.com/mnaoumov/obsidian-access-keys/blob/HEAD/images/screenshots/screenshot-desktop-2.png"><img src="images/screenshots/screenshot-desktop-2.png" alt="Alt held over a file menu: each item shows the letter that chooses it" width="600"></a>

</details>

<!-- markdownlint-enable MD033 -->

## Demo vault

**The documentation is a demo vault.** Every feature has a note that explains what it does and why you would want it, with a button you can press to watch it happen.

**[Start reading here](<./demo-vault/00 Start.md>)** — it is plain markdown, so it works on `GitHub` with nothing installed.

A copy of the vault ships with every release. You can access it via any of the following:

1. Running the `Access Keys: Open demo vault` command.
2. Downloading `access-keys-demo-vault.zip` from the [Releases](https://github.com/mnaoumov/obsidian-access-keys/releases). It unzips into a single `access-keys-demo-vault-<version>` folder.
3. Browsing its source in [`demo-vault/`](./demo-vault/README.md) in this repository.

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

## Installation

The plugin is available in [the official Community Plugins repository](https://community.obsidian.md/plugins/access-keys).

### Beta versions

To install the latest beta release of this plugin (regardless if it is available in [the official Community Plugins repository](https://community.obsidian.md) or not), follow these steps:

1. Ensure you have the [BRAT plugin](https://community.obsidian.md/plugins/obsidian42-brat) installed and enabled.
2. Click [Install via BRAT](https://intradeus.github.io/http-protocol-redirector?r=obsidian://brat?plugin=https://github.com/mnaoumov/obsidian-access-keys).
3. An Obsidian pop-up window should appear. In the window, click the `Add plugin` button once and wait a few seconds for the plugin to install.

## Development checks

Run `npm run check` to run release checks and reproduce the Community directory scanner's findings locally with `check-plugin --scanner`. See [CONTRIBUTING](./CONTRIBUTING.md) for setup. The scanner needs network access and installs its linters on each run, which can take a few minutes.

## Debugging

By default, debug messages for this plugin (id: `access-keys`) are hidden.

If you need to enable them, refer to the [documentation](https://mnaoumov.dev/obsidian-lib/guides/debugging/).

## Changelog

All notable changes to this project will be documented in the [CHANGELOG](./CHANGELOG.md).

## Contributing

Contributions are welcome — see [CONTRIBUTING](./CONTRIBUTING.md) to get set up.

## Support

<!-- markdownlint-disable MD033 -->

<a href="https://www.buymeacoffee.com/mnaoumov" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="60" width="217"></a>

<!-- markdownlint-enable MD033 -->

### Filing an issue (for AI agents and humans)

Open issues through the [issue forms](https://github.com/mnaoumov/obsidian-access-keys/issues/new/choose), not as blank issues.

To report a bug from inside Obsidian, run the `Access Keys: Report a bug` command. It opens the bug form with the plugin version, the Obsidian version and your operating system already filled in.

Filing from the CLI or the API (`gh issue create --body`, or an AI agent filing for you) skips the form, and `gh issue create --template` cannot load an issue form. In that case, open the matching form in [`.github/ISSUE_TEMPLATE/`](https://github.com/mnaoumov/obsidian-access-keys/tree/HEAD/.github/ISSUE_TEMPLATE), copy every field as a `### <label>` heading in the form's order, and fill in each one. Always state the plugin version, the Obsidian version and your operating system.

## License

© [Michael Naumov](https://github.com/mnaoumov/)
