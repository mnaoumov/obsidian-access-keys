# Workspace

With no modal or menu open, access keys reach the controls of the pane that has the focus: a note's header buttons, a sidebar's search field and buttons, or a hover popover. With nothing focused, they reach the active pane.

## A hotkey always wins

Unlike a modal, the workspace is where your hotkeys work, and many people bind `Alt` plus a letter to a command. Such a key is never given to a control, so a hotkey keeps working exactly as before, and the hint for a control simply skips that letter.

This covers every command's hotkey, the ones Obsidian ships with and the ones you set in **Settings → Hotkeys**.

## Try it

```codescript-toolkit-button
---
caption: Focus the file explorer
---
await require('/demoSetup.ts').focusFileExplorer(app);
```

Manual equivalent: click an empty spot in the file explorer.

Now hold `Alt`. Each button in the file explorer's header shows its letter. Press one to use it.

If you would rather keep the workspace to your hotkeys only, turn off **Workspace** in [05 Settings](<./05 Settings.md>).
