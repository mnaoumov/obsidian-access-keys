import type { KeymapInfo } from 'obsidian';

import { normalizeAccessKey } from './letter-assignment.ts';

/**
 * Lists the keys whose access-key chord is already a hotkey, so an access key never takes one in the workspace.
 *
 * Obsidian bakes every command's hotkeys into `KeymapInfo` entries whose `modifiers` is one comma-separated string
 * such as `Alt` or `Mod,Alt`; `Mod` means Ctrl, or Cmd on macOS.
 *
 * @param hotkeys - The baked hotkeys.
 * @param isMacOS - Whether the app runs on macOS, where the access-key chord is Ctrl+Option.
 * @returns The lower-case letters and digits taken by a hotkey.
 */
export function getHotkeyBoundAccessKeys(hotkeys: readonly KeymapInfo[], isMacOS: boolean): Set<string> {
  const accessKeyModifiers = isMacOS ? 'Alt,Ctrl' : 'Alt';
  const keys = new Set<string>();
  for (const hotkey of hotkeys) {
    const key = normalizeAccessKey(hotkey.key);
    if (key !== null && normalizeModifiers(hotkey.modifiers, isMacOS) === accessKeyModifiers) {
      keys.add(key);
    }
  }
  return keys;
}

function normalizeModifiers(modifiers: null | string, isMacOS: boolean): string {
  return (modifiers ?? '')
    .split(',')
    .map((modifier) => modifier.trim())
    .filter((modifier) => modifier !== '')
    .map((modifier) => modifier === 'Mod' ? (isMacOS ? 'Meta' : 'Ctrl') : modifier)
    .sort()
    .join(',');
}
