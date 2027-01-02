# Start here

This is an [Obsidian](https://obsidian.md/) vault that documents the [Access Keys](https://github.com/mnaoumov/obsidian-access-keys/) plugin by demonstrating it. Every feature has a note that says what it does and why you would want it, and a button you can press to watch it happen.

`Access Keys` gives Obsidian the keyboard access keys desktop dialogs have had for decades: hold `Alt` (`Ctrl+Option` on macOS) and every button, toggle, dropdown and field shows a letter; press that letter to use the control, without the mouse and without tabbing through the dialog.

## Your first minute

Below this paragraph is a **code button**, a captioned rectangle. It is not a picture of a button: **clicking it runs the code**, and the result appears underneath it. The `</>` toggle beside the caption reveals the code it runs, so nothing here is a black box.

```codescript-toolkit-button
---
caption: Open the demo form
---
require('/demoSetup.ts').openSampleModal(app);
```

A small form opens. Hold `Alt` and each control shows its letter. Press `Alt+R` to flip **Remember me**, `Alt+A` to press **Apply**, and `Alt+N` to press **Cancel**, which closes the form. **Cancel** gets `N` because **Color**, above it, already took `C`.

Every button in this vault also states its **manual equivalent**, so you learn the real steps rather than depending on the buttons.

## Features

| Note | What it covers |
| --- | --- |
| [01 Modals](<./01 Modals.md>) | Access keys in a modal, Settings included, and how each kind of control reacts. |
| [02 Menus](<./02 Menus.md>) | Access keys on the items of an open menu. |
| [03 Workspace](<./03 Workspace.md>) | Access keys in the focused pane, sidebar or popover, and why a hotkey always wins there. |
| [04 How letters are chosen](<./04 How letters are chosen.md>) | The order the plugin picks each control's letter in, and how a plugin author fixes one. |
| [05 Settings](<./05 Settings.md>) | Every setting, by the key it is stored under in `data.json`. |
