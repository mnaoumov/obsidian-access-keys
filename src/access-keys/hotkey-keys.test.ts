import {
  describe,
  expect,
  it
} from 'vitest';

import { getHotkeyBoundAccessKeys } from './hotkey-keys.ts';

describe('getHotkeyBoundAccessKeys', () => {
  const hotkeys = [
    { key: 'M', modifiers: 'Alt' },
    { key: '1', modifiers: 'Alt' },
    { key: 'Delete', modifiers: 'Alt' },
    { key: 'B', modifiers: 'Mod,Alt' },
    { key: 'C', modifiers: 'Alt,Ctrl' },
    { key: 'D', modifiers: 'Alt,Shift' },
    { key: 'E', modifiers: null },
    { key: null, modifiers: 'Alt' }
  ];

  it('lists the Alt+letter and Alt+digit hotkeys on Windows and Linux', () => {
    expect([...getHotkeyBoundAccessKeys(hotkeys, false)]).toStrictEqual(['m', '1']);
  });

  it('lists the Ctrl+Option hotkeys on macOS, where Mod is Cmd', () => {
    expect([...getHotkeyBoundAccessKeys(hotkeys, true)]).toStrictEqual(['c']);
  });
});
