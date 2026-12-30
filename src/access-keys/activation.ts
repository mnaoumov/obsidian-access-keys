import type {
  AccessKeyControl,
  AccessKeyControlKind
} from './controls.ts';

import { isHtmlTag } from './html-tag.ts';

const ACTIONS: Record<AccessKeyControlKind, (element: HTMLElement) => void> = {
  button: clickElement,
  checkbox: clickElement,
  dropdown: openDropdown,
  slider: focusElement,
  text: focusText,
  toggle: clickElement
};

const FLASH_CLASS = 'access-keys-flash';
const FLASH_DURATION_IN_MILLISECONDS = 1000;

/**
 * What a key did.
 */
export interface AccessKeyActivation {
  /**
   * The control it reached.
   */
  readonly control: AssignedAccessKeyControl;

  /**
   * `activated` when the control was used, `focused` when the key is shared and the focus moved to the control, and
   * `revealed` when the control was out of view, so it was only scrolled into view and flashed.
   */
  readonly outcome: 'activated' | 'focused' | 'revealed';
}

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
   * Whether a control can be seen where it is, rather than scrolled out of view.
   */
  readonly isInView: (element: HTMLElement) => boolean;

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
 * A control scrolled out of view is never changed unseen: the key scrolls it into view and flashes it instead, and
 * the next press, which finds it in view, acts on it.
 *
 * @param params - The controls, the key, the focused element and the view check.
 * @returns What the key did, or `null` when the key names no control.
 */
export function activateAccessKey(params: ActivateAccessKeyParams): AccessKeyActivation | null {
  const { activeElement, controls, isInView, key } = params;
  const matches = controls.filter((control) => control.key === key);
  const [first] = matches;
  if (first === undefined) {
    return null;
  }

  if (matches.length === 1) {
    if (!isInView(first.element)) {
      revealControl(first.element);
      return { control: first, outcome: 'revealed' };
    }
    activateControl(first);
    return { control: first, outcome: 'activated' };
  }

  const focusedIndex = matches.findIndex((control) => activeElement !== null && control.element.contains(activeElement));
  // After the last of them, the focus wraps around to the first. A focus changes nothing, and the browser scrolls the
  // Focused control into view by itself.
  const next = matches.find((_control, index) => index > focusedIndex) ?? first;
  next.element.focus();
  return { control: next, outcome: 'focused' };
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

/**
 * Scrolls a control into view and flashes the background around it, its settings row when it has one, so the eye
 * finds it.
 *
 * @param element - The control.
 */
export function revealControl(element: HTMLElement): void {
  element.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' });
  const flashEl = element.closest<HTMLElement>('.setting-item') ?? element;
  flashEl.classList.remove(FLASH_CLASS);
  // Reading the layout restarts the animation when the same control is flashed twice in a row.
  flashEl.getBoundingClientRect();
  flashEl.classList.add(FLASH_CLASS);
  element.win.setTimeout(() => {
    flashEl.classList.remove(FLASH_CLASS);
  }, FLASH_DURATION_IN_MILLISECONDS);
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
  if (isHtmlTag(element, 'input') || isHtmlTag(element, 'textarea')) {
    element.select();
  }
}

function openDropdown(element: HTMLElement): void {
  element.focus();
  if (!isHtmlTag(element, 'select') || typeof element.showPicker !== 'function') {
    return;
  }
  try {
    element.showPicker();
  } catch {
    // Chromium refuses the picker without a user activation; the dropdown keeps the focus, and Space or Alt+Down opens it.
  }
}
