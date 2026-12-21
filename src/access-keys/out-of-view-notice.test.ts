import {
  describe,
  expect,
  it
} from 'vitest';

import type { AssignedAccessKeyControl } from './activation.ts';
import type { AccessKeyControlKind } from './controls.ts';

import {
  formatAccessKeyChord,
  getOutOfViewMessage
} from './out-of-view-notice.ts';

function control(kind: AccessKeyControlKind, label: string, key: string): AssignedAccessKeyControl {
  return { element: document.createElement('div'), explicitKey: null, key, kind, label };
}

describe('formatAccessKeyChord', () => {
  it('names the chord of the platform', () => {
    expect(formatAccessKeyChord('w', false)).toBe('Alt+W');
    expect(formatAccessKeyChord('1', true)).toBe('Ctrl+Option+1');
  });
});

describe('getOutOfViewMessage', () => {
  it('says what was left alone and how to act on it', () => {
    expect(getOutOfViewMessage(control('toggle', 'Hardware acceleration', 'w'), false))
      .toBe('Hardware acceleration was out of view, so it was not changed. Press Alt+W again to change it.');
    expect(getOutOfViewMessage(control('button', 'Relaunch', 'r'), true))
      .toBe('Relaunch was out of view, so it was not clicked. Press Ctrl+Option+R again to click it.');
    expect(getOutOfViewMessage(control('text', '', 'n'), false))
      .toBe('The control was out of view, so it was not focused. Press Alt+N again to focus it.');
  });
});
