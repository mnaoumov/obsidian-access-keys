import type {
  AccessKeyControl,
  AccessKeyControlKind
} from './controls.ts';

const ACTIONS: Record<AccessKeyControlKind, (element: HTMLElement) => void> = {
  button: clickElement,
  checkbox: clickElement,
  dropdown: openDropdown,
  slider: focusElement,
  text: focusText,
  toggle: clickElement
};

/**
 * Parameters for {@link activateAccessKey}.
 */
export interface ActivateAccessKeyParams {
  /**
   * The element that has the focus.
   */
  readonly activeElement: Element | null;

  /**
   * The controls in scope, with their keys.
   */
  readonly controls: readonly AssignedAccessKeyControl[];

  /**
   * The key pressed.
   */
  readonly key: string;
}

/**
 * A control with the key assigned to it.
 */
export interface AssignedAccessKeyControl extends AccessKeyControl {
  /**
   * The key.
   */
  readonly key: string;
}

/**
 * Acts on the control a key names, the Windows way: a key that names one control activates it, and a key that
 * names several moves the focus to the next of them, so a second press reaches the second.
 *
 * @param params - The controls, the key and the focused element.
 * @returns The control acted on, or `null` when the key names none.
 */
export function activateAccessKey(params: ActivateAccessKeyParams): AssignedAccessKeyControl | null {
  const { activeElement, controls, key } = params;
  const matches = controls.filter((control) => control.key === key);
  const [first] = matches;
  if (first === undefined) {
    return null;
  }

  if (matches.length === 1) {
    activateControl(first);
    return first;
  }

  const focusedIndex = matches.findIndex((control) => activeElement !== null && control.element.contains(activeElement));
  // After the last of them, the focus wraps around to the first.
  const next = matches.find((_control, index) => index > focusedIndex) ?? first;
  next.element.focus();
  return next;
}

/**
 * Acts on one control: clicks a button, toggles a toggle or checkbox, focuses a field or a slider, and focuses a
 * dropdown and opens its list where the platform allows it.
 *
 * @param control - The control.
 */
export function activateControl(control: AccessKeyControl): void {
  ACTIONS[control.kind](control.element);
}

function clickElement(element: HTMLElement): void {
  element.focus();
  element.click();
}

function focusElement(element: HTMLElement): void {
  element.focus();
}

function focusText(element: HTMLElement): void {
  element.focus();
  if (element.instanceOf(HTMLInputElement) || element.instanceOf(HTMLTextAreaElement)) {
    element.select();
  }
}

function openDropdown(element: HTMLElement): void {
  element.focus();
  if (!element.instanceOf(HTMLSelectElement) || typeof element.showPicker !== 'function') {
    return;
  }
  try {
    element.showPicker();
  } catch {
    // Chromium refuses the picker without a user activation; the dropdown keeps the focus, and Space or Alt+Down opens it.
  }
}
