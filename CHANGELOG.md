# CHANGELOG

## 1.2.0

This release has 1 new feature, 3 fixes and 1 documentation change. 7 maintenance commits (tests, build, CI, refactoring, dependencies) are not listed.

### New

- **commands:** add `Request a feature` and `Start a discussion`

### Fixed

- **settings:** never save the defaults over settings that could not be read
- **notices:** keep plugin notices until read, close update notice on any button
- **manifest:** give manifest.json and the README one description

### Documentation

- add .env.example with every key of .env

## 1.1.0

This release has 3 new features, 2 fixes and 2 documentation changes. 2 maintenance commits (tests, build, CI, refactoring, dependencies) are not listed.

### New

- scroll a control out of view into view instead of changing it unseen
- keep a release of Alt after the hints from the native menu bar
- **settings:** link the update notice straight to the repository changelog

### Fixed

- give a control the user cannot see no access key
- draw the hints and act in Settings opened in its own window

### Documentation

- record the live check of a lone Alt release in the native frame
- **agents:** note that the CI release writes its notes from the commit subjects

## 1.0.1

This release has 1 fix and 7 documentation changes. 9 maintenance commits (tests, build, CI, refactoring, dependencies) are not listed.

### Fixed

- **controls:** draw one access key per Settings toggle

### Documentation

- **agents:** record the hand checks of the native menu bar and the dropdown list
- mark `obsidian-lib` as code in the architecture notes
- note the negative-tabindex skip in the architecture notes
- restructure the README around the docs site and the demo film
- build the documentation site from the demo vault
- link the community directory listing from the README
- link the CHANGELOG from the README

## 1.0.0

The first release.

### New

- Hold `Alt` (`Ctrl+Option` on macOS) to show a letter on every button, toggle, checkbox, dropdown, text field and slider in reach; press `Alt` and the letter to use the control.
- Access keys work in modals (Settings included), in menus, and in the focused pane, sidebar or popover, where a hotkey bound to the same keys still wins.
- Letters come from each control's label, or from its `accesskey` attribute, so a dialog gets the same letters every time, with any keyboard layout.
- Settings: turn access keys on or off for modals, menus and the workspace, hide the hints, and reserve letters no access key may take.
