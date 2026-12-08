import {
  describe,
  expect,
  it
} from 'vitest';

import {
  collectAccessKeyControls,
  getControlLabel
} from './controls.ts';

function render(html: string): HTMLElement {
  const root = document.createElement('div');
  root.append(...new DOMParser().parseFromString(html, 'text/html').body.childNodes);
  return root;
}

/**
 * A settings row with a toggle, as obsidian-lib renders it: Obsidian's toggle and the validation overlay over it.
 *
 * @param name - The row's name.
 * @returns The row's HTML.
 */
function toggleRow(name: string): string {
  return `
    <div class="setting-item mod-toggle">
      <div class="setting-item-info"><div class="setting-item-name">${name}</div></div>
      <div class="setting-item-control"><div class="setting-component-wrapper">
        <label class="checkbox-container" tabindex="0"><input type="checkbox" tabindex="-1"></label>
        <input tabindex="-1" class="overlay-validator">
      </div></div>
    </div>`;
}

describe('collectAccessKeyControls', () => {
  it('collects every kind of control with its label and explicit key, in document order', () => {
    const root = render(`
      <button accesskey="K">OK</button>
      <div class="clickable-icon" aria-label="Close"></div>
      <div class="menu-item"><div class="menu-item-icon"></div><div class="menu-item-title">Rename</div></div>
      <div class="setting-item">
        <div class="setting-item-info"><div class="setting-item-name">Show hints</div></div>
        <div class="setting-item-control"><div class="checkbox-container"><input type="checkbox"></div></div>
      </div>
      <input type="checkbox" title="Remember">
      <input type="radio" title="Choice">
      <select><option>One</option></select>
      <textarea placeholder="Notes"></textarea>
      <input placeholder="Name">
      <input type="search" placeholder="Find">
      <input type="range" title="Size">
      <input type="submit" value="Send">
      <input type="color">
      <input type="hidden">
    `);
    const controls = collectAccessKeyControls(root, () => true);
    expect(controls.map(({ explicitKey, kind, label }) => ({ explicitKey, kind, label }))).toStrictEqual([
      { explicitKey: 'k', kind: 'button', label: 'OK' },
      { explicitKey: null, kind: 'button', label: 'Close' },
      { explicitKey: null, kind: 'button', label: 'Rename' },
      { explicitKey: null, kind: 'toggle', label: 'Show hints' },
      { explicitKey: null, kind: 'checkbox', label: 'Remember' },
      { explicitKey: null, kind: 'checkbox', label: 'Choice' },
      { explicitKey: null, kind: 'dropdown', label: 'One' },
      { explicitKey: null, kind: 'text', label: 'Notes' },
      { explicitKey: null, kind: 'text', label: 'Name' },
      { explicitKey: null, kind: 'text', label: 'Find' },
      { explicitKey: null, kind: 'slider', label: 'Size' },
      { explicitKey: null, kind: 'button', label: 'Send' }
    ]);
  });

  it('skips disabled, hidden and editor-content controls', () => {
    const root = render(`
      <button disabled>Disabled</button>
      <div class="clickable-icon is-disabled" aria-label="Greyed"></div>
      <div role="button" aria-disabled="true">Off</div>
      <div class="cm-content"><button>Widget</button></div>
      <button class="hidden">Hidden</button>
      <button>Shown</button>
    `);
    const controls = collectAccessKeyControls(root, (element) => !element.classList.contains('hidden'));
    expect(controls.map((control) => control.label)).toStrictEqual(['Shown']);
  });

  it('collects one control per settings toggle, skipping the validation overlay laid over it', () => {
    const root = render(`${toggleRow('Modals')}${toggleRow('Menus')}`);
    const controls = collectAccessKeyControls(root, () => true);
    expect(controls.map(({ kind, label }) => ({ kind, label }))).toStrictEqual([
      { kind: 'toggle', label: 'Modals' },
      { kind: 'toggle', label: 'Menus' }
    ]);
  });

  it('skips a form field taken out of keyboard navigation, but keeps a button that is', () => {
    const root = render(`
      <input placeholder="Overlay" tabindex="-1">
      <select tabindex="-1"><option>Hidden list</option></select>
      <textarea placeholder="Hidden notes" tabindex="-1"></textarea>
      <div class="clickable-icon" aria-label="Icon" tabindex="-1"></div>
      <input placeholder="Name">
    `);
    const controls = collectAccessKeyControls(root, () => true);
    expect(controls.map((control) => control.label)).toStrictEqual(['Icon', 'Name']);
  });
});

describe('getControlLabel', () => {
  it('returns an empty string for a control with no label at all', () => {
    expect(getControlLabel(document.createElement('button'))).toBe('');
  });

  it('reads a menu item without a title from its text', () => {
    const [item] = collectAccessKeyControls(render('<div class="menu-item">Plain</div>'), () => true);
    expect(item?.label).toBe('Plain');
  });
});
