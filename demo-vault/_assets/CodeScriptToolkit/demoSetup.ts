import type { App } from 'obsidian';

import { configureCommunityPlugin } from '@mnaoumov/obsidian-lib/community-plugins';
import {
  asCodeBlock,
  createFragmentWithCodeBlocks
} from '@mnaoumov/obsidian-lib/html-element';
import {
  Menu,
  Modal,
  Notice,
  Setting
} from 'obsidian';

// Shared code for every `codescript-toolkit-button` in this vault, so each note's button stays a one-liner instead of a
// Block copy-pasted across notes.
//
// The plugin id has to match `manifest.json` exactly: `data.json` and the settings tab are keyed by it.
const PLUGIN_ID = 'access-keys';
const PLUGIN_NAME = 'Access Keys';

// The sample menu opens half-way across the window and a third of the way down.
const MENU_X_DIVISOR = 2;
const MENU_Y_DIVISOR = 3;

const SLIDER_MIN = 1;
const SLIDER_MAX = 10;
const SLIDER_STEP = 1;

/**
 * The settings a button can change.
 */
export interface DemoSettings {
  readonly reservedKeys?: string;
  readonly shouldEnableInMenus?: boolean;
  readonly shouldEnableInModals?: boolean;
  readonly shouldEnableInWorkspace?: boolean;
  readonly shouldShowHints?: boolean;
}

const DEFAULT_SETTINGS: Required<DemoSettings> = {
  reservedKeys: '',
  shouldEnableInMenus: true,
  shouldEnableInModals: true,
  shouldEnableInWorkspace: true,
  shouldShowHints: true
};

/**
 * Shows the file explorer and gives it the focus, so access keys reach its buttons.
 *
 * Manual equivalent: click an empty spot in the file explorer.
 */
export async function focusFileExplorer(app: App): Promise<void> {
  const [leaf] = app.workspace.getLeavesOfType('file-explorer');
  if (!leaf) {
    new Notice('The file explorer is not open. Open it from the left sidebar first.');
    return;
  }
  await app.workspace.revealLeaf(leaf);
  app.workspace.setActiveLeaf(leaf, { focus: true });
}

/**
 * Opens this plugin's settings tab, itself a modal whose toggles access keys reach.
 *
 * Manual equivalent: **Settings -> Community plugins -> `Access Keys`**.
 */
export function openPluginSettings(app: App): void {
  app.setting.open();
  app.setting.openTabById(PLUGIN_ID);
}

/**
 * Opens a menu in the middle of the window, so its items can be reached by their keys.
 *
 * Manual equivalent: right-click a file in the file explorer.
 */
export function openSampleMenu(): void {
  const menu = new Menu();
  for (const title of ['Open', 'Rename', 'Duplicate', 'Delete']) {
    menu.addItem((item) => {
      item.setTitle(title).onClick(() => {
        new Notice(`${title} chosen.`);
      });
    });
  }
  menu.showAtPosition({ x: activeWindow.innerWidth / MENU_X_DIVISOR, y: activeWindow.innerHeight / MENU_Y_DIVISOR });
}

/**
 * Opens a small form in a modal, with the controls access keys reach: buttons, a toggle, a dropdown, a text field
 * and a slider. Each control says what happened when it is used, so you can see the key acted.
 *
 * Manual equivalent: open any modal, such as **Settings** or a plugin's dialog.
 */
export function openSampleModal(app: App): void {
  const modal = new Modal(app);
  modal.titleEl.append(createFragmentWithCodeBlocks(`${asCodeBlock(PLUGIN_NAME)} demo form`));
  modal.contentEl.createEl('p', { text: 'Hold Alt (Ctrl+Option on macOS) to see each control\'s key, then press a key.' });
  new Setting(modal.contentEl).setName('Remember me').addToggle((toggle) => {
    toggle.onChange((value) => {
      new Notice(`Remember me is now ${value ? 'on' : 'off'}.`);
    });
  });
  new Setting(modal.contentEl).setName('Color').addDropdown((dropdown) => {
    dropdown.addOptions({ blue: 'Blue', green: 'Green', red: 'Red' }).onChange((value) => {
      new Notice(`Color is now ${value}.`);
    });
  });
  new Setting(modal.contentEl).setName('Title').addText((text) => {
    text.setPlaceholder('Type a title');
  });
  new Setting(modal.contentEl).setName('Size').addSlider((slider) => {
    slider.setLimits(SLIDER_MIN, SLIDER_MAX, SLIDER_STEP);
  });
  new Setting(modal.contentEl)
    .addButton((button) => {
      button.setButtonText('OK').setCta().onClick(() => {
        new Notice('OK pressed.');
        modal.close();
      });
    })
    .addButton((button) => {
      button.setButtonText('Apply').onClick(() => {
        new Notice('Apply pressed.');
      });
    })
    .addButton((button) => {
      button.setButtonText('Cancel').onClick(() => {
        new Notice('Cancel pressed.');
        modal.close();
      });
    });
  modal.open();
}

/**
 * Puts every setting back to the value a fresh install starts with.
 *
 * Manual equivalent: set each value back in **Settings -> Community plugins -> `Access Keys`**.
 */
export async function resetSettings(app: App): Promise<void> {
  await setSettings(app, DEFAULT_SETTINGS);
}

/**
 * Changes the plugin's settings.
 *
 * `configureCommunityPlugin` routes through the plugin's own settings component while it is loaded, so the
 * change applies live -- no window reload, and no writing `data.json` behind a running plugin's back, which
 * it would overwrite from memory as it unloads.
 *
 * Manual equivalent: change the same fields in **Settings -> Community plugins -> `Access Keys`**.
 */
export async function setSettings(app: App, settings: DemoSettings): Promise<void> {
  await configureCommunityPlugin({ app, pluginId: PLUGIN_ID, settings });
  new Notice(createFragmentWithCodeBlocks(`${asCodeBlock(PLUGIN_NAME)} settings changed: ${JSON.stringify(settings)}. They are live -- no reload needed.`));
}
