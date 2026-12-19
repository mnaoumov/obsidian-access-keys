# Access Keys

Follow the shared Obsidian workspace conventions.

## The documentation site is the demo vault

`https://mnaoumov.dev/obsidian-access-keys/` is built from `demo-vault/` by `npm run docs:build` (`buildPluginDocsSite` from `@mnaoumov/obsidian-dev-toolkit/docs-site/plugin-docs-site`, configured in `scripts/docs-site-config.ts`), and deployed by `.github/workflows/build-pages.yml` on each release or a dispatch on `main`. A numbered vault-root note becomes `guides/<slug>/` with its number dropped (`01 Modals.md` is `guides/modals/`), and `00 Start.md` is the home page. Renaming a numbered note therefore moves its URL, which the README links to. The generated pages under `docs/src/content/docs/` are gitignored.

## Architecture

- `src/access-keys/key-matcher.ts` is pure: Alt+key on Windows and Linux, Ctrl+Option+key on macOS (Chromium's `accesskey` chord), read from `event.code` so any keyboard layout and the characters Option produces still name the Latin key. AltGr (Ctrl+Alt on Windows) is never an access key.
- `src/access-keys/letter-assignment.ts` is pure: the explicit `accesskey` attribute, then the first letter of the label, a later word's first letter, any letter, a digit. Each rule runs over every control before the next.
- `src/access-keys/controls.ts` collects the controls under a root (buttons, `.clickable-icon`, `.menu-item`, Obsidian toggles, inputs, selects, text areas), skipping disabled ones, hidden ones, editor widgets and any form field with a negative `tabindex`: the hidden checkbox inside a toggle, and the validation overlay `obsidian-lib` lays over a setting's control, which would otherwise draw a second, inert hint on the same spot. A control in a settings row is labelled by the row's name.
- `src/access-keys/scope-root.ts` picks the root: the topmost `.menu`, else the topmost `.modal-container` or bare `.modal` in the body (Settings in a window of its own, `settingsPopoutWindow`, has no container), else the focused `.workspace-leaf` or `.popover`, else the active leaf.
- `src/access-keys/activation.ts` clicks a button, toggle or checkbox, focuses a field (selecting its text), a slider, or a dropdown (opening it with `showPicker`); a key shared by several controls cycles the focus.
- `src/access-keys/access-keys-component.ts` listens on every window (`forEachWindow`) in the capture phase. Obsidian's keymap listener was registered first, so a key it handled arrives `defaultPrevented` and is left alone. Every other window Obsidian opens, a workspace popout or a modal's own window, relays its keys and clicks (not `blur`) to the main window as a copy marked `isRelayed` whose `target` is still the element there; `forEachWindow` does not reach a modal's own window, so the scope and the hints come from the target's document (`event-document.ts`), and a relayed copy from a window with its own listener is skipped so a key acts once. In the workspace, every key bound to an access-key chord in `app.hotkeyManager.bakedHotkeys` is reserved, so a hotkey always wins.
- `src/access-keys/access-key-hints.ts` draws the hints in one fixed, click-through layer while the modifier is held; release, a click, a blur of the window it is drawn in or any other key removes it. A release of the modifier while hints are shown is `preventDefault`ed unless `shouldAltOpenMenuBar` is on: Electron's menu bar (`RootView::HandleKeyEvent`) acts only on keys the page left unhandled, so this keeps a look at the hints from landing in the native menu bar, the same way a hinted letter already keeps `Alt+letter` from it.

## Why these choices

- Obsidian's modal `Scope` has no parent, and a menu's scope does not include the hotkey manager, so user hotkeys never fire while a modal or menu is open: Alt+letter is free there. Only the workspace needs the hotkey reservation.
- Hints are shown only while the modifier is held. An always-on mode would need a `MutationObserver` over every open view; it was left out of the first cut.
- A `&OK` label marker was left out: the plugin reads the rendered DOM, where such a marker would be shown to the user. Authors fix a letter with the standard `accesskey` attribute.

## Validation

The standard gate and the no-app demo-vault coverage suite. The desktop integration suite (`src/access-keys.desktop.integration.test.ts`: hints, a modal, a menu, a workspace hotkey) and the demo-vault button suite need a real Obsidian; the demo-vault suite also needs `CodeScript Toolkit` in `demo-vault/.obsidian/plugins/`, which opening `demo-vault/` in Obsidian once installs.

A release is cut on CI: `gh workflow run release.yml -f bump=patch` (add `-f dry-run=true` to push nothing). Its changelog section is written from the commit subjects (the release script runs with `--no-changelog-editing`), so those subjects are the release notes; notes written by hand need a local `npm run release -- patch --changelog-file=<path>`, with the desktop suite run by hand first. The reusable workflow runs the gate and `test:integration:desktop` on a Linux runner, where the toolkit downloads Obsidian itself, then tags, publishes and moves `main`. A tag pushed by a local `npm run release` still publishes through the same file's `push: tags` trigger, and that local release runs the no-app and demo-vault suites but not `test:integration:desktop`, so run it by hand first. `npm run capture:screenshots` rewrites `images/screenshots/`, which the README shows. `npm run capture:films` records the README hero film (`src/captures/confirm-dialog.desktop-capture.integration.test.ts`) and encodes it into `images/films/`; the film must end on the frame it began with, caption included, or the encoder refuses it.

What the harness cannot show, checked by hand instead (Obsidian 1.16.1, Windows, 2026-12-09):

- The dropdown list opened by `showPicker()` is drawn in a visible window. In the harness's window even `Alt+Down`, Chromium's own way to open a dropdown, shows no list that a trusted `Down` key reaches, so the test checks only that Chromium accepts the call.
- With the native window frame, an `Alt` letter that has a hint goes to the plugin and the menu bar stays shut; a letter with no hint opens the menu bar. So `reservedKeys` set to `fevwh` is what keeps the menu bar's letters. Releasing `Alt` with no letter activated the menu bar, as Windows does, until the release after hints was marked handled. Seen on 2026-12-18: in the Settings modal a release after the hints leaves the menu bar shut with `shouldAltOpenMenuBar` off and focuses it with the setting on. In the editor a lone `Alt` never reaches the menu bar, with the setting on or off and with the plugin disabled too, so Obsidian itself consumes it there and the setting cannot change that. Checking this again needs a restart with the frame changed and a visible window.

Holding `Alt` alone needs a bare `keyDown` through `webContents.sendInputEvent`, because `pressKey` always sends a whole press. Electron accelerator names apply to `pressKey`: `Down`, not `ArrowDown`, which is silently ignored.
