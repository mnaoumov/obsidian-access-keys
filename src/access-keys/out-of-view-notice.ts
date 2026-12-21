import type { AssignedAccessKeyControl } from './activation.ts';
import type { AccessKeyControlKind } from './controls.ts';

const VERBS: Record<AccessKeyControlKind, readonly [done: string, todo: string]> = {
  button: ['clicked', 'click it'],
  checkbox: ['changed', 'change it'],
  dropdown: ['focused', 'focus it'],
  slider: ['focused', 'focus it'],
  text: ['focused', 'focus it'],
  toggle: ['changed', 'change it']
};

/**
 * Names the chord that presses a key, the way the user types it: `Alt+W`, or `Ctrl+Option+W` on macOS.
 *
 * @param key - The key, a lower-case letter or a digit.
 * @param isMacOS - Whether the platform is macOS.
 * @returns The chord.
 */
export function formatAccessKeyChord(key: string, isMacOS: boolean): string {
  return `${isMacOS ? 'Ctrl+Option' : 'Alt'}+${key.toUpperCase()}`;
}

/**
 * The notice shown when a key reached a control scrolled out of view, so it was scrolled into view and left alone.
 *
 * @param control - The control.
 * @param isMacOS - Whether the platform is macOS.
 * @returns The message, for example `Hardware acceleration was out of view, so it was not changed. Press Alt+W again
 * to change it.`
 */
export function getOutOfViewMessage(control: AssignedAccessKeyControl, isMacOS: boolean): string {
  const name = control.label === '' ? 'The control' : control.label;
  const chord = formatAccessKeyChord(control.key, isMacOS);
  const [done, todo] = VERBS[control.kind];
  return `${name} was out of view, so it was not ${done}. Press ${chord} again to ${todo}.`;
}
