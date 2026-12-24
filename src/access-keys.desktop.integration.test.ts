import type { CommonArguments } from 'obsidian-integration-testing';

import {
  evalInObsidian,
  pollInObsidian
} from 'obsidian-integration-testing';
import { getTemporaryVault } from 'obsidian-integration-testing/vitest-global-setup-plugin';
import {
  afterEach,
  describe,
  expect,
  it
} from 'vitest';

// Isolation: `npx vitest run --project integration-tests:desktop src/access-keys.desktop.integration.test.ts`.
//
// Every key goes through Electron's `sendInputEvent`, so the plugin sees the same trusted events a real keyboard
// produces. `pressKey` sends a whole press; holding the modifier on its own needs a bare `keyDown`, which
// `sendModifier` sends through the same `sendInputEvent`.

/**
 * What the steps record, under one window namespace.
 */
/* eslint-disable typescript-dev-toolkit/readonly-interface-members -- The steps' callbacks write what they saw here. */
interface AccessKeysTestState {
  applyCount: number;
  closeModal?: () => void;
  discardCount: number;
  hotkeyCount: number;
  menuChoice: string;
  pickerResult?: string;
  theme: string;
  wrapLines: boolean;
}

/**
 * The renderer window with the test's namespace.
 */
interface AccessKeysTestWindow extends Window {
  accessKeysTest?: AccessKeysTestState;
}
/* eslint-enable typescript-dev-toolkit/readonly-interface-members -- Only the two state types above are written. */

/**
 * What the covered view header's buttons did after their letters were pressed.
 */
interface CoveredHeaderState {
  readonly isMenuOpen: boolean;
  readonly mode: string;
}

/**
 * What the modal shows at one moment.
 */
interface ModalState {
  readonly activeTag: string;
  readonly applyCount: number;
  readonly discardCount: number;
  readonly hints: readonly string[];
  readonly pickerResult: string;
  readonly theme: string;
  readonly themeSelectValue: string;
  readonly wrapLines: boolean;
}

/**
 * What the scrolled modal shows at one moment.
 */
interface ScrolledModalState {
  readonly hints: readonly string[];
  readonly isHardwareAccelerationEnabled: boolean;
  readonly isHardwareAccelerationInView: boolean;
  readonly isRowFlashed: boolean;
  readonly notices: readonly string[];
}

/**
 * A toggle row of the Settings tab at one moment.
 */
interface SettingsToggleRow {
  readonly hints: readonly string[];
  readonly isEnabled: boolean;
  readonly name: string;
}

const PLUGIN_ID = 'access-keys';
const HOTKEY_COMMAND_ID = 'integration-test-hotkey';
const POLL_TIMEOUT_IN_MILLISECONDS = 10_000;

afterEach(async () => {
  await releaseAccessKeyModifier();
  await evalInObsidian({
    callback({ app, commandId, pluginId }): void {
      for (const menuEl of activeDocument.body.querySelectorAll(':scope > .menu')) {
        menuEl.remove();
      }
      (activeWindow as AccessKeysTestWindow).accessKeysTest?.closeModal?.();
      app.hotkeyManager.removeHotkeys(`${pluginId}:${commandId}`);
      app.commands.removeCommand(`${pluginId}:${commandId}`);
      delete (activeWindow as AccessKeysTestWindow).accessKeysTest;
    },
    input: { commandId: HOTKEY_COMMAND_ID, pluginId: PLUGIN_ID },
    vaultPath: vaultPath()
  });
});

describe('access keys', () => {
  it('shows a hint per control while Alt is held, and acts on the control a key names in a modal', async () => {
    await evalInObsidian({
      callback({ app, obsidianModule }): void {
        const state: AccessKeysTestState = { applyCount: 0, discardCount: 0, hotkeyCount: 0, menuChoice: '', theme: 'light', wrapLines: false };
        (activeWindow as AccessKeysTestWindow).accessKeysTest = state;
        const modal = new obsidianModule.Modal(app);
        modal.setTitle('Demo form');
        new obsidianModule.Setting(modal.contentEl).setName('Wrap lines').addToggle((toggle) => {
          toggle.setValue(state.wrapLines).onChange((value) => {
            state.wrapLines = value;
          });
        });
        new obsidianModule.Setting(modal.contentEl).setName('Theme').addDropdown((dropdown) => {
          dropdown.addOptions({ dark: 'Dark', light: 'Light', sepia: 'Sepia' }).setValue(state.theme).onChange((value) => {
            state.theme = value;
          });
        });
        new obsidianModule.Setting(modal.contentEl)
          .addButton((button) => {
            button.setButtonText('Apply').setCta().onClick(() => {
              state.applyCount++;
            });
          })
          .addButton((button) => {
            button.setButtonText('Discard').onClick(() => {
              state.discardCount++;
            });
          });
        state.closeModal = (): void => {
          modal.close();
        };
        modal.open();
      },
      input: {},
      vaultPath: vaultPath()
    });
    await waitForModalState('the modal opened', (state) => state.themeSelectValue === 'light');

    await holdAccessKeyModifier();
    const held = await waitForModalState('the hints shown', (state) => state.hints.length > 0);
    expect(held.hints).toEqual(expect.arrayContaining(['A', 'D', 'T', 'W']));
    await releaseAccessKeyModifier();
    await waitForModalState('the hints hidden', (state) => state.hints.length === 0);

    await pressAccessKey('a');
    expect(await waitForModalState('Alt+A clicked Apply', (state) => state.applyCount === 1)).toMatchObject({ discardCount: 0 });

    await pressAccessKey('d');
    await waitForModalState('Alt+D clicked Discard', (state) => state.discardCount === 1);

    await pressAccessKey('w');
    expect(await waitForModalState('Alt+W toggled Wrap lines', (state) => state.wrapLines)).toMatchObject({ applyCount: 1, discardCount: 1 });

    // Alt+T focuses the dropdown and opens its list with `showPicker()`. The check is that Chromium accepts the call,
    // Which it refuses without a user activation. Whether the list is then drawn cannot be seen here: in the harness's
    // Window even Alt+Down, Chromium's own way to open a dropdown, shows no list that a trusted Down key reaches, so the
    // List itself is checked by hand in a visible Obsidian.
    await evalInObsidian({
      callback(): void {
        const original = HTMLSelectElement.prototype.showPicker;
        HTMLSelectElement.prototype.showPicker = function showPicker(this: HTMLSelectElement): void {
          const state = (activeWindow as AccessKeysTestWindow).accessKeysTest;
          try {
            original.call(this);
            if (state) {
              state.pickerResult = 'opened';
            }
          } catch (error) {
            if (state) {
              state.pickerResult = String(error);
            }
            throw error;
          } finally {
            HTMLSelectElement.prototype.showPicker = original;
          }
        };
      },
      input: {},
      vaultPath: vaultPath()
    });
    await pressAccessKey('t');
    const focused = await waitForModalState('Alt+T asked for the Theme list', (state) => state.activeTag === 'SELECT' && state.pickerResult !== '');
    expect(focused.pickerResult).toBe('opened');
  });

  it('draws one hint per Settings toggle in view, and the drawn letter flips that toggle', async () => {
    await evalInObsidian({
      callback({ app, pluginId }): void {
        app.setting.open();
        app.setting.openTabById(pluginId);
        (activeWindow as AccessKeysTestWindow).accessKeysTest = {
          applyCount: 0,
          closeModal: (): void => {
            app.setting.close();
          },
          discardCount: 0,
          hotkeyCount: 0,
          menuChoice: '',
          theme: '',
          wrapLines: false
        };
      },
      input: { pluginId: PLUGIN_ID },
      vaultPath: vaultPath()
    });

    await holdAccessKeyModifier();
    const toggles = await pollInObsidian({
      poll: readSettingsTogglesInObsidian,
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'the hints over the Settings toggles',
      until: (rows) => rows.length >= 4 && rows.every((row) => row.hints.length > 0),
      vaultPath: vaultPath()
    });
    await releaseAccessKeyModifier();
    for (const row of toggles) {
      expect(row.hints, `the ${row.name} toggle`).toHaveLength(1);
    }
    expect(toggles.find((row) => row.name === 'Modals')?.hints).toStrictEqual(['M']);

    const menus = toggles.find((row) => row.name === 'Menus');
    const letter = menus?.hints[0] ?? '';
    expect(letter).not.toBe('');
    await pressAccessKey(letter.toLowerCase());
    const after = await pollInObsidian({
      poll: readSettingsTogglesInObsidian,
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: `Alt+${letter} flipped the Menus toggle`,
      until: (rows) => rows.find((row) => row.name === 'Menus')?.isEnabled !== menus?.isEnabled,
      vaultPath: vaultPath()
    });
    expect(after.find((row) => row.name === 'Modals')?.isEnabled).toBe(toggles.find((row) => row.name === 'Modals')?.isEnabled);
    // Put the setting back for the tests after this one.
    await pressAccessKey(letter.toLowerCase());
  });

  it('draws the hints in Settings opened in its own window, and the drawn letter flips its toggle there', async () => {
    // Settings in its own window relays its keys to the main window, as copies whose target is still the element in
    // The Settings window, so the hints and the toggle belong to that window, never to the main one.
    await evalInObsidian({
      async callback({ app, lib, pluginId }): Promise<void> {
        await lib.useVaultConfig({ values: { settingsPopoutWindow: true } });
        app.setting.open();
        app.setting.openTabById(pluginId);
      },
      input: { pluginId: PLUGIN_ID },
      vaultPath: vaultPath()
    });
    try {
      await pollInObsidian({
        poll: ({ app }) => app.setting.modalEl.win !== window && app.setting.modalEl.doc.body.querySelector('.setting-item.mod-toggle') !== null,
        timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
        timeoutMessage: 'Settings opened in its own window',
        until: (isOpen) => isOpen,
        vaultPath: vaultPath()
      });

      await sendModifierToSettingsWindow('keyDown');
      const shown = await pollInObsidian({
        poll: ({ app }) => ({
          mainHintCount: window.document.body.querySelectorAll(':scope > .access-keys-hints > .access-keys-hint').length,
          settingsHintCount: app.setting.modalEl.doc.body.querySelectorAll(':scope > .access-keys-hints > .access-keys-hint').length
        }),
        timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
        timeoutMessage: 'the hints in the Settings window',
        until: (counts) => counts.settingsHintCount >= 4,
        vaultPath: vaultPath()
      });
      expect(shown.mainHintCount).toBe(0);
      await sendModifierToSettingsWindow('keyUp');

      const wasEnabled = await evalInObsidian({ callback: isModalsToggleEnabledInObsidian, input: {}, vaultPath: vaultPath() });
      await pressModalsKeyInSettingsWindow();
      await waitForModalsToggle('Alt+M flipped the Modals toggle in the Settings window', !wasEnabled);
      // Put the setting back for the tests after this one, by a click: with Modals off, Alt+M no longer reaches Settings.
      await evalInObsidian({
        callback({ app }): void {
          const rowEl = [...app.setting.modalEl.doc.body.querySelectorAll<HTMLElement>('.setting-item.mod-toggle')]
            .find((el) => el.querySelector('.setting-item-name')?.textContent === 'Modals');
          rowEl?.querySelector<HTMLElement>('.checkbox-container')?.click();
        },
        input: {},
        vaultPath: vaultPath()
      });
      await waitForModalsToggle('a click put the Modals toggle back', wasEnabled);
    } finally {
      await evalInObsidian({
        async callback({ app, lib }): Promise<void> {
          app.setting.close();
          await lib.getVaultConfigOverride()?.restore();
        },
        input: {},
        vaultPath: vaultPath()
      });
    }
  });

  it('only scrolls a toggle out of view into view, with a notice, and flips it on the next press', async () => {
    await evalInObsidian({
      callback({ app, obsidianModule }): void {
        const modal = new obsidianModule.Modal(app);
        modal.setTitle('Scrolled settings');
        // A short scroll area, so the last row starts below its bottom edge, as Hardware acceleration does in
        // Settings > General scrolled to the top.
        modal.contentEl.setCssStyles({ maxHeight: '160px', overflowY: 'auto' });
        for (const name of ['Accent color', 'Bold headings', 'Compact list', 'Dense tables', 'Emoji picker', 'Folding', 'Gutter', 'Hardware acceleration']) {
          new obsidianModule.Setting(modal.contentEl).setName(name).addToggle((toggle) => {
            toggle.setValue(false);
          });
        }
        (activeWindow as AccessKeysTestWindow).accessKeysTest = {
          applyCount: 0,
          closeModal: (): void => {
            modal.close();
          },
          discardCount: 0,
          hotkeyCount: 0,
          menuChoice: '',
          theme: '',
          wrapLines: false
        };
        modal.open();
      },
      input: {},
      vaultPath: vaultPath()
    });
    const opened = await waitForScrolledModalState('the scrolled modal opened', (state) => state.hints.length === 0 && !state.isHardwareAccelerationInView);
    expect(opened.isHardwareAccelerationEnabled).toBe(false);

    await holdAccessKeyModifier();
    const held = await waitForScrolledModalState('the hints in the scrolled modal', (state) => state.hints.length > 0);
    await releaseAccessKeyModifier();
    expect(held.hints).toContain('A');
    expect(held.hints).not.toContain('H');

    await pressAccessKey('h');
    const revealed = await waitForScrolledModalState('Alt+H scrolled Hardware acceleration into view', (state) => state.isHardwareAccelerationInView);
    expect(revealed.isHardwareAccelerationEnabled).toBe(false);
    expect(revealed.isRowFlashed).toBe(true);
    // The notice opens with the plugin's name, so its text is matched at the end.
    expect(revealed.notices).toContainEqual(expect.stringMatching(/Hardware acceleration was out of view, so it was not changed\. Press Alt\+H again to change it\.$/u));

    await pressAccessKey('h');
    const flipped = await waitForScrolledModalState('the second Alt+H flipped Hardware acceleration', (state) => state.isHardwareAccelerationEnabled);
    expect(flipped.isHardwareAccelerationInView).toBe(true);
  });

  it('chooses a menu item by its key', async () => {
    await evalInObsidian({
      callback({ obsidianModule }): void {
        const state: AccessKeysTestState = { applyCount: 0, discardCount: 0, hotkeyCount: 0, menuChoice: '', theme: '', wrapLines: false };
        (activeWindow as AccessKeysTestWindow).accessKeysTest = state;
        const menu = new obsidianModule.Menu();
        for (const title of ['Copy path', 'Pin', 'Reveal in navigation']) {
          menu.addItem((item) => {
            item.setTitle(title).onClick(() => {
              state.menuChoice = title;
            });
          });
        }
        menu.showAtPosition({ x: 200, y: 200 });
      },
      input: {},
      vaultPath: vaultPath()
    });
    await pollInObsidian({
      poll: () => activeDocument.body.querySelectorAll(':scope > .menu .menu-item').length,
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'the menu opened',
      until: (count) => count === 3,
      vaultPath: vaultPath()
    });

    await holdAccessKeyModifier();
    const hints = await waitForHints('the menu hints', (keys) => keys.length === 3);
    expect([...hints].sort()).toStrictEqual(['C', 'P', 'R']);
    await releaseAccessKeyModifier();

    await pressAccessKey('p');
    const result = await pollInObsidian({
      poll: () => (activeWindow as AccessKeysTestWindow).accessKeysTest?.menuChoice ?? '',
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'Alt+P chose Pin',
      until: (choice) => choice !== '',
      vaultPath: vaultPath()
    });
    expect(result).toBe('Pin');
  });

  it('gives the view header buttons a notice covers no hint, and leaves their letters to Obsidian', async () => {
    await evalInObsidian({
      async callback({ app }): Promise<void> {
        const state: AccessKeysTestState = { applyCount: 0, discardCount: 0, hotkeyCount: 0, menuChoice: '', theme: '', wrapLines: false };
        (activeWindow as AccessKeysTestWindow).accessKeysTest = state;
        const previousFile = app.vault.getFileByPath('Before covered header.md') ?? await app.vault.create('Before covered header.md', '# Before\n');
        const file = app.vault.getFileByPath('Covered header.md') ?? await app.vault.create('Covered header.md', '# Covered header\n');
        const leaf = app.workspace.getLeaf(false);
        // A note opened before it enables Navigate back, at the left end of the view header, which no notice covers.
        await leaf.openFile(previousFile, { active: true });
        await leaf.openFile(file, { active: true, state: { mode: 'source' } });
        app.workspace.setActiveLeaf(leaf, { focus: true });
        // An earlier test's notice may still be on screen, over the same buttons.
        for (const noticeEl of activeDocument.querySelectorAll('.notice')) {
          noticeEl.remove();
        }
      },
      input: {},
      vaultPath: vaultPath()
    });

    await holdAccessKeyModifier();
    const uncovered = await waitForHints('the view header hints', (keys) => keys.includes('M'));
    await releaseAccessKeyModifier();
    expect(uncovered).toEqual(expect.arrayContaining(['C', 'M', 'N']));

    // A notice that stays until it is closed, the way the demo vault's notice did: Obsidian draws notices at the top
    // Right of the window, over the view header's mode toggle and More options.
    await evalInObsidian({
      callback({ obsidianModule }): void {
        const notice = new obsidianModule.Notice('A notice long enough to cover the buttons at the right end of the view header.', 0);
        const state = (activeWindow as AccessKeysTestWindow).accessKeysTest;
        if (state) {
          state.closeModal = (): void => {
            notice.hide();
          };
        }
      },
      input: {},
      vaultPath: vaultPath()
    });
    // What is drawn on top of the middle of each shown view header button, once the notice has slid in.
    const coveredBy = await pollInObsidian({
      poll: () =>
        [...activeDocument.body.querySelectorAll<HTMLElement>(':scope .workspace-leaf.mod-active .view-actions .clickable-icon')].filter((el) => el.isShown()).map((el) => {
          const box = el.getBoundingClientRect();
          return activeDocument.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2)?.closest('.notice') ? 'notice' : 'button';
        }),
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: 'the notice covered the view header buttons',
      until: (hits) => hits.length === 2 && hits.every((hit) => hit === 'notice'),
      vaultPath: vaultPath()
    });
    expect(coveredBy).toStrictEqual(['notice', 'notice']);

    await holdAccessKeyModifier();
    const covered = await waitForHints('the hints with the notice shown', (keys) => keys.includes('N'));
    await releaseAccessKeyModifier();
    expect(covered).not.toContain('C');
    expect(covered).not.toContain('M');

    await pressAccessKey('c');
    await pressAccessKey('m');
    const result = await evalInObsidian({
      callback({ app, obsidianModule }): CoveredHeaderState {
        return {
          isMenuOpen: activeDocument.body.querySelector(':scope > .menu') !== null,
          mode: app.workspace.getActiveViewOfType(obsidianModule.MarkdownView)?.getMode() ?? ''
        };
      },
      input: {},
      vaultPath: vaultPath()
    });
    expect(result).toStrictEqual({ isMenuOpen: false, mode: 'source' });
  });

  it('lets a bound Alt+letter hotkey win in the workspace, and skips its letter', async () => {
    await evalInObsidian({
      async callback({ app }): Promise<void> {
        const state: AccessKeysTestState = { applyCount: 0, discardCount: 0, hotkeyCount: 0, menuChoice: '', theme: '', wrapLines: false };
        (activeWindow as AccessKeysTestWindow).accessKeysTest = state;
        const file = app.vault.getFileByPath('Access keys.md') ?? await app.vault.create('Access keys.md', '# Access keys\n');
        const leaf = app.workspace.getLeaf(false);
        await leaf.openFile(file, { active: true, state: { mode: 'preview' } });
        app.workspace.setActiveLeaf(leaf, { focus: true });
      },
      input: {},
      vaultPath: vaultPath()
    });

    // The letters the active leaf's controls get with no hotkey in the way.
    await holdAccessKeyModifier();
    const before = await waitForHints('the workspace hints', (keys) => keys.length > 0);
    await releaseAccessKeyModifier();
    const letter = before.find((key) => /^[A-Z]$/u.test(key)) ?? '';
    expect(letter).not.toBe('');
    const key = letter.toLowerCase();

    await evalInObsidian({
      callback({ app, commandId, hotkeyKey, pluginId }): void {
        const plugin = app.plugins.getPlugin(pluginId);
        if (!plugin) {
          throw new Error(`${pluginId} is not loaded.`);
        }
        plugin.addCommand({
          callback: () => {
            const state = (activeWindow as AccessKeysTestWindow).accessKeysTest;
            if (state) {
              state.hotkeyCount++;
            }
          },
          id: commandId,
          name: 'Integration test hotkey'
        });
        // Bound as the user's own hotkey, the way the Hotkeys settings tab binds one.
        app.hotkeyManager.setHotkeys(`${pluginId}:${commandId}`, [{ key: hotkeyKey.toUpperCase(), modifiers: ['Alt'] }]);
        app.hotkeyManager.bake();
      },
      input: { commandId: HOTKEY_COMMAND_ID, hotkeyKey: key, pluginId: PLUGIN_ID },
      vaultPath: vaultPath()
    });

    await holdAccessKeyModifier();
    const after = await waitForHints('the workspace hints with the hotkey bound', (keys) => keys.length > 0);
    await releaseAccessKeyModifier();
    expect(after).not.toContain(letter);

    await pressAccessKey(key);
    const result = await pollInObsidian({
      poll: () => ({
        hotkeyCount: (activeWindow as AccessKeysTestWindow).accessKeysTest?.hotkeyCount ?? 0,
        isMenuOpen: activeDocument.body.querySelector(':scope > .menu') !== null,
        isModalOpen: activeDocument.body.querySelector(':scope > .modal-container') !== null
      }),
      timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: `Alt+${letter} ran the hotkey`,
      until: (state) => state.hotkeyCount > 0,
      vaultPath: vaultPath()
    });
    expect(result).toStrictEqual({ hotkeyCount: 1, isMenuOpen: false, isModalOpen: false });
  });
});

async function holdAccessKeyModifier(): Promise<void> {
  await sendModifier('keyDown');
}

/**
 * Whether the Modals toggle of the Settings window is on.
 *
 * @param input - The evaluation's arguments.
 * @returns Whether it is on.
 */
function isModalsToggleEnabledInObsidian(input: CommonArguments): boolean {
  const rowEl = [...input.app.setting.modalEl.doc.body.querySelectorAll<HTMLElement>('.setting-item.mod-toggle')]
    .find((el) => el.querySelector('.setting-item-name')?.textContent === 'Modals');
  return rowEl?.querySelector('.checkbox-container')?.classList.contains('is-enabled') ?? false;
}

async function pressAccessKey(key: string): Promise<void> {
  await evalInObsidian({
    async callback({ key: keyName, lib }): Promise<void> {
      await lib.pressKey({ key: keyName, modifiers: ['Alt'] });
    },
    input: { key },
    vaultPath: vaultPath()
  });
}

/**
 * Sends Alt+M, the Modals toggle's access key, to the window Settings is open in.
 */
async function pressModalsKeyInSettingsWindow(): Promise<void> {
  await evalInObsidian({
    callback({ app }): void {
      const { webContents } = app.setting.modalEl.win.electronWindow;
      webContents.sendInputEvent({ keyCode: 'Alt', modifiers: ['alt'], type: 'keyDown' });
      webContents.sendInputEvent({ keyCode: 'M', modifiers: ['alt'], type: 'keyDown' });
      webContents.sendInputEvent({ keyCode: 'M', modifiers: ['alt'], type: 'keyUp' });
      webContents.sendInputEvent({ keyCode: 'Alt', modifiers: [], type: 'keyUp' });
    },
    input: {},
    vaultPath: vaultPath()
  });
}

function readModalStateInObsidian(): ModalState {
  const state = (activeWindow as AccessKeysTestWindow).accessKeysTest;
  return {
    activeTag: activeDocument.activeElement?.tagName ?? '',
    applyCount: state?.applyCount ?? 0,
    discardCount: state?.discardCount ?? 0,
    hints: [...activeDocument.body.querySelectorAll(':scope > .access-keys-hints > .access-keys-hint')].map((el) => el.textContent),
    pickerResult: state?.pickerResult ?? '',
    theme: state?.theme ?? '',
    themeSelectValue: activeDocument.body.querySelector<HTMLSelectElement>(':scope .modal select')?.value ?? '',
    wrapLines: state?.wrapLines ?? false
  };
}

/**
 * What the scrolled modal shows: the drawn hints, the Hardware acceleration toggle and whether it is in the modal's
 * scroll area, and the notices on screen.
 *
 * @returns The state.
 */
function readScrolledModalStateInObsidian(): ScrolledModalState {
  const rowEl = [...activeDocument.body.querySelectorAll<HTMLElement>(':scope > .modal-container .setting-item')]
    .find((el) => el.querySelector('.setting-item-name')?.textContent === 'Hardware acceleration');
  const toggleEl = rowEl?.querySelector<HTMLElement>('.checkbox-container');
  const scrollEl = activeDocument.body.querySelector<HTMLElement>(':scope > .modal-container .modal-content');
  const toggleRect = toggleEl?.getBoundingClientRect();
  const scrollRect = scrollEl?.getBoundingClientRect();
  return {
    hints: [...activeDocument.body.querySelectorAll(':scope > .access-keys-hints > .access-keys-hint')].map((el) => el.textContent),
    isHardwareAccelerationEnabled: toggleEl?.classList.contains('is-enabled') ?? false,
    isHardwareAccelerationInView: toggleRect !== undefined && scrollRect !== undefined && toggleRect.top >= scrollRect.top
      && toggleRect.bottom <= scrollRect.bottom,
    isRowFlashed: rowEl?.classList.contains('access-keys-flash') ?? false,
    notices: [...activeDocument.body.querySelectorAll(':scope .notice-container .notice')].map((el) => el.textContent)
  };
}

/**
 * Each toggle row of the open Settings tab, with the hints drawn on its toggle.
 *
 * @returns The rows.
 */
function readSettingsTogglesInObsidian(): SettingsToggleRow[] {
  const hintEls = [...activeDocument.body.querySelectorAll<HTMLElement>(':scope > .access-keys-hints > .access-keys-hint')];
  const tabRect = activeDocument.body.querySelector<HTMLElement>(':scope > .modal-container .vertical-tab-content')?.getBoundingClientRect();
  // The tab is longer than its window, and a toggle scrolled out of view keeps its letter but gets no hint.
  const rowEls = [...activeDocument.body.querySelectorAll<HTMLElement>(':scope > .modal-container .vertical-tab-content .setting-item.mod-toggle')].filter((rowEl) => {
    const rect = rowEl.querySelector<HTMLElement>('.checkbox-container')?.getBoundingClientRect();
    return rect !== undefined && tabRect !== undefined && rect.top < tabRect.bottom && rect.bottom > tabRect.top;
  });
  return rowEls.map((rowEl) => {
    const toggleEl = rowEl.querySelector<HTMLElement>('.checkbox-container');
    const rect = toggleEl?.getBoundingClientRect();
    const hints = rect
      ? hintEls.filter((hintEl) =>
        hintEl.style.getPropertyValue('--access-keys-hint-left') === `${String(rect.left)}px`
        && hintEl.style.getPropertyValue('--access-keys-hint-top') === `${String(rect.top)}px`
      ).map((hintEl) => hintEl.textContent)
      : [];
    return {
      hints,
      isEnabled: toggleEl?.classList.contains('is-enabled') ?? false,
      name: rowEl.querySelector('.setting-item-name')?.textContent ?? ''
    };
  });
}

async function releaseAccessKeyModifier(): Promise<void> {
  await sendModifier('keyUp');
}

async function sendModifier(type: 'keyDown' | 'keyUp'): Promise<void> {
  await evalInObsidian({
    callback({ type: eventType }): void {
      // A bare Alt press or release: `pressKey` always sends a whole press, so it cannot hold the modifier down.
      activeWindow.electron.remote.getCurrentWebContents().sendInputEvent({ keyCode: 'Alt', modifiers: eventType === 'keyDown' ? ['alt'] : [], type: eventType });
    },
    input: { type },
    vaultPath: vaultPath()
  });
}

/**
 * Holds or releases the access-key modifier in the window Settings is open in.
 *
 * @param type - Whether to hold or release it.
 */
async function sendModifierToSettingsWindow(type: 'keyDown' | 'keyUp'): Promise<void> {
  await evalInObsidian({
    callback({ app, type: eventType }): void {
      app.setting.modalEl.win.electronWindow.webContents.sendInputEvent({
        keyCode: 'Alt',
        modifiers: eventType === 'keyDown' ? ['alt'] : [],
        type: eventType
      });
    },
    input: { type },
    vaultPath: vaultPath()
  });
}

function vaultPath(): string {
  return getTemporaryVault().path;
}

async function waitForHints(step: string, isDone: (keys: readonly string[]) => boolean): Promise<string[]> {
  return await pollInObsidian({
    poll: () => [...activeDocument.body.querySelectorAll(':scope > .access-keys-hints > .access-keys-hint')].map((el) => el.textContent),
    timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: step,
    until: isDone,
    vaultPath: vaultPath()
  });
}

async function waitForModalState(step: string, isDone: (state: ModalState) => boolean): Promise<ModalState> {
  return await pollInObsidian({
    poll: readModalStateInObsidian,
    timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: step,
    until: isDone,
    vaultPath: vaultPath()
  });
}

async function waitForModalsToggle(step: string, isEnabled: boolean): Promise<void> {
  await pollInObsidian({
    poll: isModalsToggleEnabledInObsidian,
    timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: step,
    until: (value) => value === isEnabled,
    vaultPath: vaultPath()
  });
}

async function waitForScrolledModalState(step: string, isDone: (state: ScrolledModalState) => boolean): Promise<ScrolledModalState> {
  return await pollInObsidian({
    poll: readScrolledModalStateInObsidian,
    timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: step,
    until: isDone,
    vaultPath: vaultPath()
  });
}
