import type { PluginNoticeComponent } from '@mnaoumov/obsidian-lib/components/plugin-notice-component';
import type { PluginManifest } from 'obsidian';

import { Plugin as ObsidianPlugin } from 'obsidian';
import {
  App,
  Plugin as PluginHost
} from 'obsidian-test-mocks/obsidian';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { Plugin } from './plugin.ts';
import { setBodyHtml } from './test-helpers/set-body-html.test.helper.ts';

describe('AccessKeys', () => {
  let plugin: Plugin;

  // The plugin's own `onload` runs once here, so the tests below prove what it registers, not only what it imports.
  // A named function rather than an inline `async` callback, because jest types its hooks as returning `any`.
  beforeAll(loadPlugin);

  afterAll(() => {
    plugin.unload();
  });

  async function loadPlugin(): Promise<void> {
    const manifest: PluginManifest = {
      author: 'test',
      description: 'test',
      id: 'test-plugin',
      minAppVersion: '0.0.0',
      name: 'Test Plugin',
      version: '0.0.0'
    };
    plugin = new Plugin(App.createConfigured__().asOriginalType__(), manifest);
    await plugin.onload();
  }

  it('extends the Obsidian Plugin class', () => {
    expect(Plugin.prototype).toBeInstanceOf(ObsidianPlugin);
  });

  it('registers the Report a bug, Request a feature and Start a discussion commands', () => {
    expect(PluginHost.fromOriginalType2__(plugin).commands__.has('report-bug')).toBe(true);
    expect(PluginHost.fromOriginalType2__(plugin).commands__.has('request-feature')).toBe(true);
    expect(PluginHost.fromOriginalType2__(plugin).commands__.has('start-discussion')).toBe(true);
  });

  it('clicks a modal button on its access key', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div>');
    const button = document.querySelector('button');
    if (button) {
      // Jsdom lays nothing out, so Obsidian's `isShown()` would call every control hidden.
      button.isShown = (): boolean => true;
      // Nor does it give a box, which the out-of-view check needs.
      button.getBoundingClientRect = (): DOMRect => DOMRect.fromRect({ height: 20, width: 40, x: 10, y: 10 });
    }
    // Nor a hit test, which the check for a covered control needs.
    document.elementFromPoint = (): Element | null => button;
    const onClick = vi.fn();
    button?.addEventListener('click', onClick);
    window.dispatchEvent(new KeyboardEvent('keydown', { altKey: true, cancelable: true, code: 'KeyO', key: 'o' }));
    expect(onClick).toHaveBeenCalledOnce();
    document.body.replaceChildren();
  });

  it('leaves the access key of a button something covers to Obsidian', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div><div class="notice">Saved</div>');
    const button = document.querySelector('button');
    if (button === null) {
      throw new Error('No button.');
    }
    button.isShown = (): boolean => true;
    button.getBoundingClientRect = (): DOMRect => DOMRect.fromRect({ height: 20, width: 40, x: 10, y: 10 });
    document.elementFromPoint = (): Element | null => document.querySelector('.notice');
    const onClick = vi.fn();
    button.addEventListener('click', onClick);
    const $event = new KeyboardEvent('keydown', { altKey: true, cancelable: true, code: 'KeyO', key: 'o' });
    window.dispatchEvent($event);
    expect(onClick).not.toHaveBeenCalled();
    expect($event.defaultPrevented).toBe(false);
    Reflect.deleteProperty(document, 'elementFromPoint');
    document.body.replaceChildren();
  });

  it('only scrolls a modal button out of view into view, with a notice', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div>');
    const button = document.querySelector('button');
    if (button === null) {
      throw new Error('No button.');
    }
    button.isShown = (): boolean => true;
    button.getBoundingClientRect = (): DOMRect => DOMRect.fromRect({ height: 20, width: 40, x: 10, y: window.innerHeight + 100 });
    button.scrollIntoView = vi.fn();
    // The notice goes through the plugin's notice component, which the mocks do not draw.
    const noticeComponent = Reflect.get(plugin, 'pluginNoticeComponent') as PluginNoticeComponent;
    const showNotice = vi.spyOn(noticeComponent, 'showNotice');
    const onClick = vi.fn();
    button.addEventListener('click', onClick);
    window.dispatchEvent(new KeyboardEvent('keydown', { altKey: true, cancelable: true, code: 'KeyO', key: 'o' }));
    expect(onClick).not.toHaveBeenCalled();
    expect(showNotice).toHaveBeenCalledWith('OK was out of view, so it was not clicked. Press Alt+O again to click it.');
    document.body.replaceChildren();
  });
});
