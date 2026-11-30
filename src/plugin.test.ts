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

  it('registers the Report a bug command', () => {
    expect(PluginHost.fromOriginalType2__(plugin).commands__.has('report-bug')).toBe(true);
  });

  it('clicks a modal button on its access key', () => {
    setBodyHtml('<div class="modal-container"><div class="modal"><button>OK</button></div></div>');
    const button = document.querySelector('button');
    if (button) {
      // Jsdom lays nothing out, so Obsidian's `isShown()` would call every control hidden.
      button.isShown = (): boolean => true;
    }
    const onClick = vi.fn();
    button?.addEventListener('click', onClick);
    window.dispatchEvent(new KeyboardEvent('keydown', { altKey: true, cancelable: true, code: 'KeyO', key: 'o' }));
    expect(onClick).toHaveBeenCalledOnce();
    document.body.replaceChildren();
  });
});
