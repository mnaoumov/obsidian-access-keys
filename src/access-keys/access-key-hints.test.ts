import {
  describe,
  expect,
  it
} from 'vitest';

import { AccessKeyHints } from './access-key-hints.ts';

function attach<T extends HTMLElement>(element: T): T {
  document.body.append(element);
  return element;
}

describe('AccessKeyHints', () => {
  it('draws one upper-case badge per control at its corner, and removes them all', () => {
    const button = attach(document.createElement('button'));
    const hints = new AccessKeyHints();
    expect(hints.isShown).toBe(false);

    hints.show(document, [{ element: button, explicitKey: null, key: 'o', kind: 'button', label: 'OK' }]);
    hints.show(document, [{ element: button, explicitKey: null, key: 'c', kind: 'button', label: 'Cancel' }]);
    expect(hints.isShown).toBe(true);
    const badges = [...document.querySelectorAll<HTMLElement>('.access-keys-hints .access-keys-hint')];
    expect(badges.map((badge) => badge.textContent)).toStrictEqual(['C']);
    expect(badges[0]?.style.getPropertyValue('--access-keys-hint-left')).toBe('0px');
    expect(badges[0]?.style.getPropertyValue('--access-keys-hint-top')).toBe('0px');

    hints.hide();
    expect(hints.isShown).toBe(false);
    expect(document.querySelector('.access-keys-hints')).toBeNull();
    button.remove();
  });
});
