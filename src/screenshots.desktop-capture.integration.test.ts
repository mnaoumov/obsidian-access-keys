/**
 * @file
 *
 * Produces the desktop frames of the access-key hints, driving a real Obsidian and writing
 * `images/screenshots/screenshot-desktop-N.png`. These frames are the README images and the community directory
 * listing shots.
 *
 * Excluded from `npm run test:integration` by its file name, see the `capture-screenshots:desktop` project in
 * `scripts/vitest-config.ts`. Capturing is an explicit operation (`npm run capture:screenshots`).
 */

import {
  mkdirSync,
  writeFileSync
} from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { setTimeout as sleepInNode } from 'node:timers/promises';
import {
  applyObsidianTheme,
  captureObsidianScreenshot,
  evalInObsidian,
  pollInObsidian,
  readPngDimensions
} from 'obsidian-integration-testing';
import { getTemporaryVault } from 'obsidian-integration-testing/vitest-global-setup-plugin';
import {
  afterEach,
  beforeAll,
  describe,
  expect,
  it
} from 'vitest';

const WIDTH_IN_PIXELS = 1200;
const HEIGHT_IN_PIXELS = 800;
const SETTLE_DELAY_IN_MILLISECONDS = 1500;
const POLL_TIMEOUT_IN_MILLISECONDS = 30_000;
const NOTE_PATH = 'Project plan.md';
const IMAGES_DIRECTORY = join(process.cwd(), 'images', 'screenshots');

/**
 * The part of Electron's `BrowserWindow` the capture sizes the window with.
 */
interface ElectronBrowserWindow {
  readonly setContentSize: (width: number, height: number) => void;
}

/**
 * Electron's remote module, which reaches the main-process window from the renderer.
 */
interface ElectronRemote {
  readonly getCurrentWindow: () => ElectronBrowserWindow;
}

/**
 * The desktop renderer's window, which can load Electron's remote module.
 */
interface ElectronWindow extends Window {
  readonly require: (id: '@electron/remote') => ElectronRemote;
}

beforeAll(async () => {
  await applyObsidianTheme({ theme: 'dark', vaultPath: vaultPath() });
  await evalInObsidian({
    callback: async ({ app, heightInPixels, notePath, widthInPixels }): Promise<void> => {
      const RESIZE_SETTLE_DELAY_IN_MILLISECONDS = 500;
      const browserWindow = (activeWindow as ElectronWindow).require('@electron/remote').getCurrentWindow();
      browserWindow.setContentSize(widthInPixels, heightInPixels);
      await sleep(RESIZE_SETTLE_DELAY_IN_MILLISECONDS);
      // The window's viewport and its content size differ by a border, which the second call takes off.
      browserWindow.setContentSize(2 * widthInPixels - activeWindow.innerWidth, 2 * heightInPixels - activeWindow.innerHeight);
      const file = await app.vault.create(notePath, 'Milestones, owners and dates for the spring release.\n');
      await app.workspace.getLeaf(false).openFile(file, { active: true, state: { mode: 'preview' } });
      app.workspace.leftSplit.collapse();
      app.workspace.rightSplit.collapse();
    },
    input: { heightInPixels: HEIGHT_IN_PIXELS, notePath: NOTE_PATH, widthInPixels: WIDTH_IN_PIXELS },
    vaultPath: vaultPath()
  });
});

afterEach(async () => {
  await sendModifier('keyUp');
  await evalInObsidian({
    callback({ app }): void {
      for (const menuEl of activeDocument.body.querySelectorAll(':scope > .menu')) {
        menuEl.remove();
      }
      app.setting.close();
    },
    input: {},
    vaultPath: vaultPath()
  });
});

describe('desktop store screenshots', () => {
  it('1 - the hints over the plugin settings in the Settings modal', async () => {
    await evalInObsidian({
      callback({ app }): void {
        app.setting.open();
        app.setting.openTabById('access-keys');
      },
      input: {},
      vaultPath: vaultPath()
    });
    await showHints((count) => count >= 5);
    await shoot(1);
  });

  it('2 - the hints over a file menu', async () => {
    await evalInObsidian({
      callback({ app, notePath, obsidianModule }): void {
        const file = app.vault.getFileByPath(notePath);
        if (!file) {
          throw new Error(`No ${notePath}.`);
        }
        const menu = new obsidianModule.Menu();
        app.workspace.trigger('file-menu', menu, file, 'more-options');
        menu.showAtPosition({ x: 640, y: 120 });
      },
      input: { notePath: NOTE_PATH },
      vaultPath: vaultPath()
    });
    await showHints((count) => count >= 3);
    await shoot(2);
  });
});

async function sendModifier(type: 'keyDown' | 'keyUp'): Promise<void> {
  await evalInObsidian({
    callback({ type: eventType }): void {
      activeWindow.electron.remote.getCurrentWebContents().sendInputEvent({ keyCode: 'Alt', modifiers: eventType === 'keyDown' ? ['alt'] : [], type: eventType });
    },
    input: { type },
    vaultPath: vaultPath()
  });
}

async function shoot(index: number): Promise<void> {
  await sleepInNode(SETTLE_DELAY_IN_MILLISECONDS);
  const bytes = await captureObsidianScreenshot({
    heightInPixels: HEIGHT_IN_PIXELS,
    vaultPath: vaultPath(),
    widthInPixels: WIDTH_IN_PIXELS
  });
  expect(readPngDimensions(bytes)).toStrictEqual({ heightInPixels: HEIGHT_IN_PIXELS, widthInPixels: WIDTH_IN_PIXELS });

  mkdirSync(IMAGES_DIRECTORY, { recursive: true });
  writeFileSync(join(IMAGES_DIRECTORY, `screenshot-desktop-${String(index)}.png`), bytes);
}

async function showHints(isEnough: (count: number) => boolean): Promise<void> {
  // The layout settles first, so each badge sits where its control ends up.
  await sleepInNode(SETTLE_DELAY_IN_MILLISECONDS);
  await sendModifier('keyDown');
  await pollInObsidian({
    poll: () => activeDocument.body.querySelectorAll(':scope > .access-keys-hints > .access-keys-hint').length,
    timeoutInMilliseconds: POLL_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: 'the hints shown',
    until: isEnough,
    vaultPath: vaultPath()
  });
}

function vaultPath(): string {
  return getTemporaryVault().path;
}
