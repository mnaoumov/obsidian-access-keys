# Menus

An open menu, such as a file's right-click menu, gets letters on its items. A menu opened from a modal sits on top of it, so while it is open the letters belong to the menu.

```codescript-toolkit-button
---
caption: Open a sample menu
---
require('/demoSetup.ts').openSampleMenu();
```

Manual equivalent: right-click a file in the file explorer.

Hold `Alt` to see the letters, then press one: `Alt+O` chooses **Open** and `Alt+R` chooses **Rename**. **Duplicate** and **Delete** both start with `D`, so the first gets `D` and the second takes the next free letter of its name.

The menu's own keys keep working beside the access keys: the arrow keys move through it, `Enter` chooses, and `Escape` closes it.
