import {
  describe,
  expect,
  it
} from 'vitest';

import type { AccessKeyEventLike } from './key-matcher.ts';

import {
  getAccessKeyFromEvent,
  isAccessKeyModifierPress,
  isAccessKeyModifierRelease
} from './key-matcher.ts';

function keyEvent(overrides: Partial<AccessKeyEventLike>): AccessKeyEventLike {
  return {
    altKey: false,
    code: '',
    ctrlKey: false,
    key: '',
    metaKey: false,
    shiftKey: false,
    ...overrides
  };
}

describe('getAccessKeyFromEvent', () => {
  it('reads Alt+letter on Windows and Linux from the physical key', () => {
    expect(getAccessKeyFromEvent(keyEvent({ altKey: true, code: 'KeyO', key: 'щ' }), false)).toBe('o');
    expect(getAccessKeyFromEvent(keyEvent({ altKey: true, code: 'Digit3', key: '3' }), false)).toBe('3');
  });

  it('reads Ctrl+Option+letter on macOS', () => {
    expect(getAccessKeyFromEvent(keyEvent({ altKey: true, code: 'KeyA', ctrlKey: true, key: 'å' }), true)).toBe('a');
    expect(getAccessKeyFromEvent(keyEvent({ altKey: true, code: 'KeyA' }), true)).toBeNull();
  });

  it('ignores AltGr, Shift, Meta, a missing Alt and keys that are not letters or digits', () => {
    expect(getAccessKeyFromEvent(keyEvent({ altKey: true, code: 'KeyA', ctrlKey: true }), false)).toBeNull();
    expect(getAccessKeyFromEvent(keyEvent({ altKey: true, code: 'KeyA', shiftKey: true }), false)).toBeNull();
    expect(getAccessKeyFromEvent(keyEvent({ altKey: true, code: 'KeyA', metaKey: true }), false)).toBeNull();
    expect(getAccessKeyFromEvent(keyEvent({ code: 'KeyA' }), false)).toBeNull();
    expect(getAccessKeyFromEvent(keyEvent({ altKey: true, code: 'Enter' }), false)).toBeNull();
  });
});

describe('isAccessKeyModifierPress', () => {
  it('is Alt alone on Windows and Linux', () => {
    expect(isAccessKeyModifierPress(keyEvent({ altKey: true, key: 'Alt' }), false)).toBe(true);
    expect(isAccessKeyModifierPress(keyEvent({ altKey: true, code: 'KeyA', key: 'a' }), false)).toBe(false);
    expect(isAccessKeyModifierPress(keyEvent({ key: 'Alt' }), false)).toBe(false);
  });

  it('is the second of Ctrl and Option on macOS', () => {
    expect(isAccessKeyModifierPress(keyEvent({ altKey: true, ctrlKey: true, key: 'Alt' }), true)).toBe(true);
    expect(isAccessKeyModifierPress(keyEvent({ altKey: true, ctrlKey: true, key: 'Control' }), true)).toBe(true);
    expect(isAccessKeyModifierPress(keyEvent({ altKey: true, ctrlKey: true, key: 'a' }), true)).toBe(false);
  });
});

describe('isAccessKeyModifierRelease', () => {
  it('is Alt everywhere and Control on macOS', () => {
    expect(isAccessKeyModifierRelease(keyEvent({ key: 'Alt' }), false)).toBe(true);
    expect(isAccessKeyModifierRelease(keyEvent({ key: 'Control' }), false)).toBe(false);
    expect(isAccessKeyModifierRelease(keyEvent({ key: 'Control' }), true)).toBe(true);
  });
});
