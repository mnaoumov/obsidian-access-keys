# How letters are chosen

Each time you hold `Alt`, the plugin reads the controls in reach, top to bottom, and gives each a letter by these rules, the way Windows does:

1. The letter its author chose with the HTML `accesskey` attribute, if there is one.
2. The first letter of its label.
3. The first letter of a later word of the label.
4. Any other letter of the label.
5. A digit, `1` to `9` then `0`.

Each rule runs over every control before the next rule starts. So a control whose first letter is free keeps it, even when an earlier control would have taken that letter as a fallback.

Only Latin letters and digits are used, read from the key's position on the keyboard. So access keys work with any keyboard layout, and a control whose label has no Latin letter gets a digit.

The same dialog gets the same letters every time it opens, since the rules depend only on its labels.

## Controls scrolled out of view

Every control in reach gets its letter, including one scrolled out of view in a long dialog such as **Settings**, so a letter you have learned stays the same wherever the list is scrolled. Only the controls you can see show their letter while `Alt` is held.

A letter never changes a control you cannot see. When its control is out of view, `Alt` and the letter scroll it into view, flash it, and show a notice such as *Hardware acceleration was out of view, so it was not changed. Press Alt+W again to change it.* The same letter pressed again then acts on it.

## For plugin authors

To fix a control's letter, give it an `accesskey` attribute:

```ts
button.buttonEl.setAttr('accesskey', 's');
```

Obsidian's own Chromium honours the attribute too, but shows no hint for it; with `Access Keys` installed the letter is shown and wins over the rules above.
