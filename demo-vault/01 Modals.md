# Modals

A modal is where access keys help most: a dialog full of controls you would otherwise reach with the mouse or a long run of `Tab` presses. Obsidian turns your hotkeys off while a modal is open, so the `Alt` letters are always free there.

## Every kind of control

```codescript-toolkit-button
---
caption: Open the demo form
---
require('/demoSetup.ts').openSampleModal(app);
```

Manual equivalent: open any dialog, such as **Settings**.

Hold `Alt` to see the letters, then try each kind:

1. A **button** is pressed: `Alt+A` presses **Apply**.
2. A **toggle** or checkbox flips: `Alt+R` flips **Remember me**.
3. A **dropdown** gets the focus and opens its list: `Alt+C` opens **Color**. Since **Color** comes first, **Cancel** falls back to the next free letter of its name, `N`.
4. A **text field** gets the focus with its text selected, ready to type over: **Title**.
5. A **slider** gets the focus, so the arrow keys move it: **Size**.

A control inside a settings row takes its letter from the row's name, which is the label you read.

When two controls end up with the same letter (only an author's explicit `accesskey` can do that), the key moves the focus between them instead of pressing either, the way Windows does. Press `Enter` or `Space` to use the focused one.

## Settings

The Settings window is a modal too, so every toggle and dropdown in it has a letter.

```codescript-toolkit-button
---
caption: Open the Access Keys settings
---
require('/demoSetup.ts').openPluginSettings(app);
```

Manual equivalent: **Settings → Community plugins → `Access Keys`**.

Hold `Alt` there: each setting's toggle shows the first free letter of the setting's name.
