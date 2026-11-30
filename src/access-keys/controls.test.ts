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
