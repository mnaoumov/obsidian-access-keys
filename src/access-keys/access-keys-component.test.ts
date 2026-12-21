import type { HotkeyManager } from '@obsidian-typings/obsidian-public-latest';
import type { App as AppOriginal } from 'obsidian';

import { strictProxy } from '@mnaoumov/typescript-test-toolkit/strict-proxy';
import { App } from 'obsidian-test-mocks/obsidian';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { PluginSettings } from '../plugin-settings.ts';
import { setBodyHtml } from '../test-helpers/set-body-html.test.helper.ts';
import { AccessKeysComponent } from './access-keys-component.ts';

interface Setup {
  readonly bake: ReturnType<typeof vi.fn>;
  readonly component: AccessKeysComponent;
  readonly hidden: Set<HTMLElement>;
  readonly outOfView: Set<HTMLElement>;
  readonly settings: PluginSettings;
  readonly showNotice: ReturnType<typeof vi.fn>;
}

let setup: Setup;

function createSetup(isMacOS = false): Setup {
  const app: AppOriginal = App.createConfigured__().asOriginalType__();
  const hotkeyManager = strictProxy<HotkeyManager>({
    bake(): void {
      hotkeyManager.baked = true;
    },
    baked: false,
    bakedHotkeys: [{ key: 'M', modifiers: 'Alt' }]
  });
  const bake = vi.spyOn(hotkeyManager, 'bake');
  app.hotkeyManager = hotkeyManager;
  const settings = new PluginSettings();
  const hidden = new Set<HTMLElement>();
  const outOfView = new Set<HTMLElement>();
  const showNotice = vi.fn();
  const component = new AccessKeysComponent({
    app,
    getSettings: (): PluginSettings => settings,
    isInView: (element): boolean => !outOfView.has(element),
    isMacOS,
    isVisible: (element): boolean => !hidden.has(element),
    showNotice
  });
  component.load();
  return { bake, component, hidden, outOfView, settings, showNotice };
}

function hintCount(): number {
  return document.querySelectorAll('.access-keys-hint').length;
}

function press(init: KeyboardEventInit, type: 'keydown' | 'keyup' = 'keydown'): KeyboardEvent {
  const $event = new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init });
  window.dispatchEvent($event);
  return $event;
}

/**
 * Dispatches on the main window the copy Obsidian relays from another window: marked `isRelayed`, with the target
 * still the element in the window the key was pressed in.
 *
 * @param init - The key.
 * @param target - The element the key was pressed on.
 * @returns The copy.
 */
function relay(init: KeyboardEventInit, target: EventTarget): KeyboardEvent {
  const $event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  Object.defineProperties($event, {
    isRelayed: { value: true },
    target: { get: () => target }
  });
  window.dispatchEvent($event);
  return $event;
}

beforeEach(() => {
  setup = createSetup();
});

afterEach(() => {
  setup.component.unload();
  document.body.replaceChildren();
});

describe('AccessKeysComponent', () => {
  it('clicks the modal button whose key is pressed, and swallows the key', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button id="ok">OK</button><button id="cancel">Cancel</button></div></div>');
    const onClick = vi.fn();
    document.querySelector('#cancel')?.addEventListener('click', onClick);
    const $event = press({ altKey: true, code: 'KeyC', key: 'c' });
    expect(onClick).toHaveBeenCalledOnce();
    expect($event.defaultPrevented).toBe(true);
  });

  it('leaves a key no control has, and a key Obsidian already handled', () => {
    setBodyHtml('<div class="menu"><div class="menu-item"><div class="menu-item-title">Rename</div></div></div>');
    const onClick = vi.fn();
    document.querySelector('.menu-item')?.addEventListener('click', onClick);
    expect(press({ altKey: true, code: 'KeyZ', key: 'z' }).defaultPrevented).toBe(false);

    const handled = new KeyboardEvent('keydown', { altKey: true, cancelable: true, code: 'KeyR', key: 'r' });
    handled.preventDefault();
    window.dispatchEvent(handled);
    expect(onClick).not.toHaveBeenCalled();

    press({ altKey: true, code: 'KeyR', key: 'r' });
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('ignores keys that are not access keys and areas that are turned off', () => {
    setBodyHtml('<div class="menu"><div class="menu-item">Rename</div></div>');
    const onClick = vi.fn();
    document.querySelector('.menu-item')?.addEventListener('click', onClick);
    press({ code: 'KeyR', key: 'r' });
    setup.settings.shouldEnableInMenus = false;
    press({ altKey: true, code: 'KeyR', key: 'r' });
    expect(onClick).not.toHaveBeenCalled();

    document.body.replaceChildren();
    expect(press({ altKey: true, code: 'KeyR', key: 'r' }).defaultPrevented).toBe(false);
  });

  it('keeps a hotkey\'s key from the workspace, but not from a modal', () => {
    setBodyHtml('<div class="workspace-leaf mod-active"><button id="more">More</button><button id="menu">Menu</button></div>');
    const scope = { area: 'workspace' as const, root: document.querySelector<HTMLElement>('.workspace-leaf') ?? document.body };
    expect(setup.component.getAssignedControls(scope).map((control) => control.key)).toStrictEqual(['o', 'e']);
    expect(setup.component.getAssignedControls({ ...scope, area: 'modal' }).map((control) => control.key)).toStrictEqual(['m', 'e']);
    expect(setup.bake).toHaveBeenCalledOnce();

    setup.component.getAssignedControls(scope);
    expect(setup.bake).toHaveBeenCalledOnce();
  });

  it('gives a control the user cannot see no hint and no letter, and leaves its key to Obsidian', () => {
    setBodyHtml('<div class="workspace-leaf mod-active"><button id="back">Back</button><button id="more">More options</button></div>');
    const more = document.querySelector<HTMLElement>('#more');
    if (more === null) {
      throw new Error('No More options button.');
    }
    setup.hidden.add(more);
    const onClick = vi.fn();
    more.addEventListener('click', onClick);

    press({ altKey: true, code: 'AltLeft', key: 'Alt' });
    expect([...document.querySelectorAll('.access-keys-hint')].map((hint) => hint.textContent)).toStrictEqual(['B']);
    press({ code: 'AltLeft', key: 'Alt' }, 'keyup');

    const $event = press({ altKey: true, code: 'KeyO', key: 'o' });
    expect(onClick).not.toHaveBeenCalled();
    expect($event.defaultPrevented).toBe(false);
  });

  it('honours the reserved keys', () => {
    setup.settings.reservedKeys = 'o';
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div>');
    const root = document.querySelector<HTMLElement>('.modal') ?? document.body;
    expect(setup.component.getAssignedControls({ area: 'modal', root }).map((control) => control.key)).toStrictEqual(['k']);

    setup.settings.reservedKeys = 'abcdefghijklmnopqrstuvwxyz0123456789';
    expect(setup.component.getAssignedControls({ area: 'modal', root })).toStrictEqual([]);
  });

  it('shows the hints while Alt is held and hides them on release, a click, a blur or another key', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div>');

    press({ altKey: true, key: 'Alt' });
    expect(hintCount()).toBe(1);
    press({ altKey: true, key: 'Alt', repeat: true });
    expect(hintCount()).toBe(1);
    press({ key: 'Alt' }, 'keyup');
    expect(hintCount()).toBe(0);

    press({ altKey: true, key: 'Alt' });
    window.dispatchEvent(new MouseEvent('mousedown'));
    expect(hintCount()).toBe(0);

    press({ altKey: true, key: 'Alt' });
    window.dispatchEvent(new FocusEvent('blur'));
    expect(hintCount()).toBe(0);

    press({ altKey: true, key: 'Alt' });
    press({ key: 'a' }, 'keyup');
    expect(hintCount()).toBe(1);
    press({ altKey: true, code: 'KeyZ', key: 'z' });
    expect(hintCount()).toBe(0);

    press({ altKey: true, key: 'Alt' });
    const handled = new KeyboardEvent('keydown', { cancelable: true, key: 'x' });
    handled.preventDefault();
    window.dispatchEvent(handled);
    expect(hintCount()).toBe(0);
  });

  it('keeps a release of Alt after the hints from the menu bar, unless the setting asks for it', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div>');

    press({ altKey: true, key: 'Alt' });
    expect(press({ key: 'Alt' }, 'keyup').defaultPrevented).toBe(true);
    expect(press({ key: 'Alt' }, 'keyup').defaultPrevented).toBe(false);

    setup.settings.shouldAltOpenMenuBar = true;
    press({ altKey: true, key: 'Alt' });
    expect(press({ key: 'Alt' }, 'keyup').defaultPrevented).toBe(false);

    setup.settings.shouldAltOpenMenuBar = false;
    setup.settings.shouldShowHints = false;
    press({ altKey: true, key: 'Alt' });
    expect(press({ key: 'Alt' }, 'keyup').defaultPrevented).toBe(false);
  });

  it('shows no hints when they are turned off or there is nothing to act on', () => {
    setup.settings.shouldShowHints = false;
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div>');
    press({ altKey: true, key: 'Alt' });
    expect(document.querySelector('.access-keys-hint')).toBeNull();

    setup.settings.shouldShowHints = true;
    document.body.replaceChildren();
    press({ altKey: true, key: 'Alt' });
    expect(document.querySelector('.access-keys-hint')).toBeNull();
  });

  it('removes its hints and listeners on unload', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div>');
    press({ altKey: true, key: 'Alt' });
    setup.component.unload();
    expect(document.querySelector('.access-keys-hint')).toBeNull();
    press({ altKey: true, key: 'Alt' });
    expect(document.querySelector('.access-keys-hint')).toBeNull();
  });

  it('acts in the window a relayed key was pressed in, when that window has no listener of its own', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button id="main">Main</button></div></div>');
    // The document of the other window. One with no window of its own stands in for it: an iframe's elements would
    // Fail the main window's `instanceof` checks, which Obsidian's `instanceOf` passes across windows.
    const otherDoc = new DOMParser().parseFromString('<div class="modal-container"><div class="modal"><button id="ok">OK</button></div></div>', 'text/html');
    const onOtherClick = vi.fn();
    const onMainClick = vi.fn();
    otherDoc.querySelector('#ok')?.addEventListener('click', onOtherClick);
    document.querySelector('#main')?.addEventListener('click', onMainClick);

    relay({ altKey: true, key: 'Alt' }, otherDoc.body);
    expect([...otherDoc.querySelectorAll('.access-keys-hint')].map((hintEl) => hintEl.textContent)).toStrictEqual(['O']);
    expect(hintCount()).toBe(0);

    expect(relay({ altKey: true, code: 'KeyO', key: 'o' }, otherDoc.body).defaultPrevented).toBe(true);
    expect(otherDoc.querySelectorAll('.access-keys-hint')).toHaveLength(0);
    expect(onOtherClick).toHaveBeenCalledOnce();
    expect(onMainClick).not.toHaveBeenCalled();
  });

  it('skips a relayed copy of a key from a window it listens on itself', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button id="ok">OK</button></div></div>');
    const onClick = vi.fn();
    document.querySelector('#ok')?.addEventListener('click', onClick);
    relay({ altKey: true, key: 'Alt' }, document.body);
    expect(hintCount()).toBe(0);
    expect(relay({ altKey: true, code: 'KeyO', key: 'o' }, document.body).defaultPrevented).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('scrolls a control out of view into view and tells why it was left alone, and acts once it is in view', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><div class="setting-item"><div class="setting-item-name">Hardware acceleration</div><div class="setting-item-control"><div class="checkbox-container"></div></div></div></div></div>');
    const toggle = document.querySelector<HTMLElement>('.checkbox-container');
    if (toggle === null) {
      throw new Error('No toggle.');
    }
    const onClick = vi.fn();
    toggle.addEventListener('click', onClick);
    const scrollIntoView = vi.fn();
    toggle.scrollIntoView = scrollIntoView;
    setup.outOfView.add(toggle);

    press({ altKey: true, key: 'Alt' });
    expect(hintCount()).toBe(0);
    expect(press({ altKey: true, code: 'KeyH', key: 'h' }).defaultPrevented).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(document.querySelector('.setting-item')?.classList.contains('access-keys-flash')).toBe(true);
    expect(setup.showNotice).toHaveBeenCalledWith('Hardware acceleration was out of view, so it was not changed. Press Alt+H again to change it.');

    setup.outOfView.delete(toggle);
    press({ altKey: true, code: 'KeyH', key: 'h' });
    expect(onClick).toHaveBeenCalledOnce();
    expect(setup.showNotice).toHaveBeenCalledOnce();
  });

  it('uses Ctrl+Option on macOS', () => {
    setup.component.unload();
    setup = createSetup(true);
    setBodyHtml('<div class="modal-container"><div class="modal"><button id="ok">OK</button></div></div>');
    const onClick = vi.fn();
    document.querySelector('#ok')?.addEventListener('click', onClick);
    press({ altKey: true, code: 'KeyO', key: 'ø' });
    expect(onClick).not.toHaveBeenCalled();
    press({ altKey: true, code: 'KeyO', ctrlKey: true, key: 'ø' });
    expect(onClick).toHaveBeenCalledOnce();
    press({ key: 'Control' }, 'keyup');
  });
});
