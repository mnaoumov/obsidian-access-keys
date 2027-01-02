# Settings

Every setting `Access Keys` stores, listed by the **key it is written under in `data.json`** rather than by its display label, which is what you see when you open the file, hit a sync conflict, or read a support thread.

Find them in Obsidian under **Settings → Community plugins → `Access Keys`**.

## Where access keys act

- `shouldEnableInModals`
  - on by default, shown as **Modals**. Access keys reach the controls of an open modal, Settings included. See [01 Modals](<./01 Modals.md>).
- `shouldEnableInMenus`
  - on by default, shown as **Menus**. Access keys reach the items of an open menu. See [02 Menus](<./02 Menus.md>).
- `shouldEnableInWorkspace`
  - on by default, shown as **Workspace**. Access keys reach the controls of the focused pane, sidebar or popover; a hotkey on the same key always wins. See [03 Workspace](<./03 Workspace.md>).

## Hints and keys

- `shouldShowHints`
  - on by default, shown as **Show hints**. Each control shows its letter while `Alt` (`Ctrl+Option` on macOS) is held. With it off the keys still work; you just do not see them.
- `reservedKeys`
  - empty by default, shown as **Reserved keys**. Letters and digits no control may take. If you use the **native** window frame on Windows or Linux, Obsidian's menu bar answers `Alt+F`, `E`, `V`, `W` and `H`; enter `fevwh` to leave those to it.
- `shouldAltOpenMenuBar`
  - off by default, shown as **Alt alone opens the menu bar**. With the **native** window frame on Windows or Linux, releasing `Alt` with no letter moves the focus to Obsidian's menu bar, so the next letter you press goes to a menu. While the hints are shown, the plugin keeps that release from the menu bar, so a look at the hints leaves the focus where it was. Turn this on to get the standard Windows behavior back. When no hints were shown, `Alt` reaches the menu bar either way.

## Try it

The changes apply live, with no reload.

```codescript-toolkit-button
---
caption: Turn the hints off
---
await require('/demoSetup.ts').setSettings(app, { shouldShowHints: false });
```

Manual equivalent: turn off **Show hints** in the settings tab.

```codescript-toolkit-button
---
caption: Reserve the native menu bar's letters
---
await require('/demoSetup.ts').setSettings(app, { reservedKeys: 'fevwh' });
```

Manual equivalent: type `fevwh` into **Reserved keys**.

When you are done, put everything back:

```codescript-toolkit-button
---
caption: Reset every setting to its default
---
await require('/demoSetup.ts').resetSettings(app);
```

Manual equivalent: set each value back in the settings tab.
