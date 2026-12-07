/**
 * @file
 *
 * Records the README's hero film: Obsidian asks before it deletes a note, `Alt` held shows each button's letter,
 * and `Alt` with the letter of `Cancel` answers the dialog with no mouse.
 *
 * It writes PNG frames and a manifest into `demo-films/confirm-dialog/` through `startFilm()`, and
 * `npm run capture:films` then encodes them into `images/films/` with `encode-demo-films`. The frames are
 * ignored by git; the GIF, the MP4 and the poster are committed.
 *
 * **The film ends on the frame it began with**, so the GIF does not jump when it repeats: `Cancel` closes the
 * dialog, the note stays, and the modifier is released. `encode-demo-films --loop=fail` refuses the film
 * otherwise.
 *
 * Every key goes through Electron's `sendInputEvent`, so the plugin sees the trusted events a real keyboard
 * produces. Holding `Alt` alone needs a bare `keyDown`, because `pressKey` always sends a whole press.
 *
 * Excluded from `npm run test:integration` by its file name, and routed by folder to the
 * `capture-films:desktop` project in `scripts/vitest-config.ts`.
 */

import { startFilm } from '@mnaoumov/obsidian-dev-toolkit/demo-films/film-recorder';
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
  beforeAll,
  describe,
  expect,
  it
} from 'vitest';

/**
 * The README film shape: 1200x720 CSS pixels, shot at twice that and shown at width 600.
 */
const WIDTH_IN_PIXELS = 1200;
const HEIGHT_IN_PIXELS = 720;

/**
 * Device pixels per CSS pixel, so the film stays sharp on a high-density screen. The PNG size is the CSS size times
 * this.
 */
const DEVICE_SCALE_FACTOR = 2;

const FILMS_DIRECTORY = join(process.cwd(), 'demo-films');
const FILM_NAME = 'confirm-dialog';

const NOTE_PATH = 'Project plan.md';
const NOTE_CONTENT = 'Milestones, owners and dates for the spring release.\n\n- Design review on Monday\n- Beta to testers on the 14th\n- Release notes drafted by Anna\n';

/**
 * The button the film presses, by its text.
 */
const BUTTON_TEXT = 'Cancel';

const FIRST_CAPTION = 'A note open in Obsidian';

const HINT_SELECTOR = ':scope > .access-keys-hints > .access-keys-hint';
const MODAL_SELECTOR = ':scope > .modal-container';

/**
 * A render settle: a poll can say the state behind a frame has arrived, never that its pixels have.
 */
const SETTLE_DELAY_IN_MILLISECONDS = 900;

const WAIT_TIMEOUT_IN_MILLISECONDS = 60_000;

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
    callback: async ({ app, heightInPixels, noteContent, notePath, widthInPixels }): Promise<void> => {
      const RESIZE_SETTLE_DELAY_IN_MILLISECONDS = 500;
      const browserWindow = (activeWindow as ElectronWindow).require('@electron/remote').getCurrentWindow();
      browserWindow.setContentSize(widthInPixels, heightInPixels);
      await sleep(RESIZE_SETTLE_DELAY_IN_MILLISECONDS);
      // The window's viewport and its content size differ by a border, which the second call takes off.
      browserWindow.setContentSize(2 * widthInPixels - activeWindow.innerWidth, 2 * heightInPixels - activeWindow.innerHeight);
      const file = await app.vault.create(notePath, noteContent);
      await app.workspace.getLeaf(false).openFile(file, { active: true, state: { mode: 'preview' } });
      app.workspace.leftSplit.collapse();
      app.workspace.rightSplit.collapse();
    },
    input: { heightInPixels: HEIGHT_IN_PIXELS, noteContent: NOTE_CONTENT, notePath: NOTE_PATH, widthInPixels: WIDTH_IN_PIXELS },
    vaultPath: vaultPath()
  });
  await settle();
});

describe('desktop demo film', () => {
  it('confirm-dialog - answer a dialog with Alt and a button\'s letter', async () => {
    const film = await startFilm({ filmsFolder: FILMS_DIRECTORY, name: FILM_NAME, scale: DEVICE_SCALE_FACTOR, theme: 'dark' });

    await film.shot(await shoot(), { caption: FIRST_CAPTION, hold: 1.2 });

    await openDeleteDialog();
    await film.shot(await shoot(), { caption: 'Obsidian asks before it deletes a note', hold: 1.5 });

    const letter = await showHintsAndReadButtonLetter();
    await film.shot(await shoot(), { caption: 'Hold Alt: each button shows its letter', hold: 2 });

    await pressAccessKeyAndWaitForDialogClosed(letter);
    await sendModifier('keyUp');
    await waitForHintsHidden();
    await film.shot(await shoot(), { caption: `Alt+${letter.toUpperCase()} answers ${BUTTON_TEXT}, no mouse`, hold: 1.5 });

    // The caption is part of the frame, so the film ends on its first frame, caption included.
    await film.shot(await shoot(), { caption: FIRST_CAPTION, hold: 0.5 });

    const manifest = await film.finish();
    expect(manifest.frames).toHaveLength(5);
  });
});

async function openDeleteDialog(): Promise<void> {
  await pollInObsidian({
    input: { modalSelector: MODAL_SELECTOR, notePath: NOTE_PATH },
    poll: ({ modalSelector }) => activeDocument.body.querySelector(modalSelector) !== null,
    start({ app, notePath }): void {
      const file = app.vault.getFileByPath(notePath);
      if (!file) {
        throw new Error(`No ${notePath}.`);
      }
      // Not awaited: the promise settles only when the dialog is answered, which is what the film does next.
      app.fileManager.promptForDeletion(file).catch((error: unknown) => {
        console.error(error);
      });
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: 'the delete dialog never opened',
    until: (isOpen: boolean): boolean => isOpen,
    vaultPath: vaultPath()
  });
  await settle();
}

async function pressAccessKeyAndWaitForDialogClosed(letter: string): Promise<void> {
  await evalInObsidian({
    async callback({ letter: key, lib }): Promise<void> {
      await lib.pressKey({ key, modifiers: ['Alt'] });
    },
    input: { letter },
    vaultPath: vaultPath()
  });
  await pollInObsidian({
    input: { modalSelector: MODAL_SELECTOR, notePath: NOTE_PATH },
    poll: ({ app, modalSelector, notePath }) => activeDocument.body.querySelector(modalSelector) === null && app.vault.getFileByPath(notePath) !== null,
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: `Alt+${letter} never answered ${BUTTON_TEXT}`,
    until: (isClosedWithNoteKept: boolean): boolean => isClosedWithNoteKept,
    vaultPath: vaultPath()
  });
}

async function sendModifier(type: 'keyDown' | 'keyUp'): Promise<void> {
  await evalInObsidian({
    callback({ type: eventType }): void {
      activeWindow.electron.remote.getCurrentWebContents().sendInputEvent({ keyCode: 'Alt', modifiers: eventType === 'keyDown' ? ['alt'] : [], type: eventType });
    },
    input: { type },
    vaultPath: vaultPath()
  });
}

async function settle(): Promise<void> {
  await sleepInNode(SETTLE_DELAY_IN_MILLISECONDS);
}

async function shoot(): Promise<Uint8Array> {
  const bytes = await captureObsidianScreenshot({
    deviceScaleFactor: DEVICE_SCALE_FACTOR,
    heightInPixels: DEVICE_SCALE_FACTOR * HEIGHT_IN_PIXELS,
    vaultPath: vaultPath(),
    widthInPixels: DEVICE_SCALE_FACTOR * WIDTH_IN_PIXELS
  });

  expect(readPngDimensions(bytes)).toStrictEqual({
    heightInPixels: DEVICE_SCALE_FACTOR * HEIGHT_IN_PIXELS,
    widthInPixels: DEVICE_SCALE_FACTOR * WIDTH_IN_PIXELS
  });

  return bytes;
}

/**
 * Holds `Alt`, waits for the hints, and reads the letter drawn at the filmed button: each hint sits at its control's
 * top-left corner, and the last one there is drawn on top.
 *
 * @returns The button's access key, lowercase.
 */
async function showHintsAndReadButtonLetter(): Promise<string> {
  await sendModifier('keyDown');
  const letter = await pollInObsidian({
    input: { buttonText: BUTTON_TEXT, hintSelector: HINT_SELECTOR, modalSelector: MODAL_SELECTOR },
    poll: ({ buttonText, hintSelector, modalSelector }) => {
      const buttonEl = [...activeDocument.body.querySelectorAll(`${modalSelector} button`)].find((el) => el.textContent.trim() === buttonText);
      if (!buttonEl) {
        return '';
      }
      const buttonRect = buttonEl.getBoundingClientRect();
      const MAX_DISTANCE_IN_PIXELS = 2;
      let drawnLetter = '';
      for (const hintEl of activeDocument.body.querySelectorAll<HTMLElement>(hintSelector)) {
        const left = Number.parseFloat(hintEl.style.getPropertyValue('--access-keys-hint-left'));
        const top = Number.parseFloat(hintEl.style.getPropertyValue('--access-keys-hint-top'));
        if (Math.abs(left - buttonRect.left) <= MAX_DISTANCE_IN_PIXELS && Math.abs(top - buttonRect.top) <= MAX_DISTANCE_IN_PIXELS) {
          drawnLetter = hintEl.textContent.toLowerCase();
        }
      }
      return drawnLetter;
    },
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: `no hint over the ${BUTTON_TEXT} button`,
    until: (key: string): boolean => key !== '',
    vaultPath: vaultPath()
  });
  await settle();
  return letter;
}

function vaultPath(): string {
  return getTemporaryVault().path;
}

async function waitForHintsHidden(): Promise<void> {
  await pollInObsidian({
    input: { hintSelector: HINT_SELECTOR },
    poll: ({ hintSelector }) => activeDocument.body.querySelectorAll(hintSelector).length,
    timeoutInMilliseconds: WAIT_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: 'the hints never went away',
    until: (count: number): boolean => count === 0,
    vaultPath: vaultPath()
  });
  await settle();
}
