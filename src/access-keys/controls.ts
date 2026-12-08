import { normalizeAccessKey } from './letter-assignment.ts';

/**
 * A control an access key can reach.
 */
export interface AccessKeyControl {
  /**
   * The element the key acts on.
   */
  readonly element: HTMLElement;

  /**
   * The key its author chose through the `accesskey` attribute, or `null`.
   */
  readonly explicitKey: null | string;

  /**
   * How the key acts on it.
   */
  readonly kind: AccessKeyControlKind;

  /**
   * The label the user reads for it.
   */
  readonly label: string;
}

/**
 * How an access key acts on a control.
 */
export type AccessKeyControlKind = 'button' | 'checkbox' | 'dropdown' | 'slider' | 'text' | 'toggle';

const CONTROL_SELECTOR = [
  'button',
  '[role="button"]',
  '.clickable-icon',
  '.menu-item',
  '.checkbox-container',
  'input',
  'select',
  'textarea'
].join(', ');

const TEXT_INPUT_TYPES = new Set(['', 'email', 'number', 'password', 'search', 'tel', 'text', 'url']);
const BUTTON_INPUT_TYPES = new Set(['button', 'reset', 'submit']);

/**
 * Collects the controls under a root, in document order.
 *
 * A control is skipped when it is disabled, hidden, inside the editor's text, or a form field taken out of keyboard
 * navigation with a negative `tabindex`, such as the hidden checkbox inside an Obsidian toggle (the toggle itself is
 * the control) or the validation overlay obsidian-lib lays over a setting's control.
 *
 * @param root - The menu, modal or workspace leaf.
 * @param isVisible - Whether an element is shown; Obsidian's `isShown()` in the app.
 * @returns The controls.
 */
export function collectAccessKeyControls(root: HTMLElement, isVisible: (element: HTMLElement) => boolean): AccessKeyControl[] {
  const controls: AccessKeyControl[] = [];
  for (const element of root.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)) {
    const kind = getControlKind(element);
    if (kind === null || isExcluded(element) || !isVisible(element)) {
      continue;
    }
    controls.push({
      element,
      explicitKey: normalizeAccessKey(element.getAttribute('accesskey')),
      kind,
      label: getControlLabel(element)
    });
  }
  return controls;
}

/**
 * Reads the label the user sees for a control.
 *
 * A control in a settings row takes the row's name, a menu item its title, and anything else its ARIA label, its
 * text, its placeholder or its tooltip, in that order.
 *
 * @param element - The control.
 * @returns The label, or an empty string.
 */
export function getControlLabel(element: HTMLElement): string {
  const settingName = element.closest('.setting-item-control')?.closest('.setting-item')?.querySelector('.setting-item-name')?.textContent;
  const menuTitle = element.classList.contains('menu-item') ? element.querySelector('.menu-item-title')?.textContent : undefined;
  const candidates = [
    settingName,
    menuTitle,
    element.getAttribute('aria-label'),
    element.textContent,
    element.getAttribute('placeholder'),
    element.getAttribute('title'),
    element.instanceOf(HTMLInputElement) && BUTTON_INPUT_TYPES.has(element.type) ? element.value : null
  ];
  return candidates.map((candidate) => (candidate ?? '').trim()).find((candidate) => candidate !== '') ?? '';
}

function getControlKind(element: HTMLElement): AccessKeyControlKind | null {
  if (element.classList.contains('checkbox-container')) {
    return 'toggle';
  }
  if (element.instanceOf(HTMLSelectElement)) {
    return 'dropdown';
  }
  if (element.instanceOf(HTMLTextAreaElement)) {
    return 'text';
  }
  if (element.instanceOf(HTMLInputElement)) {
    return getInputKind(element.type);
  }
  return 'button';
}

function getInputKind(type: string): AccessKeyControlKind | null {
  if (type === 'checkbox' || type === 'radio') {
    return 'checkbox';
  }
  if (type === 'range') {
    return 'slider';
  }
  if (BUTTON_INPUT_TYPES.has(type)) {
    return 'button';
  }
  return TEXT_INPUT_TYPES.has(type) ? 'text' : null;
}

function isExcluded(element: HTMLElement): boolean {
  return element.matches(':disabled, .is-disabled, [aria-disabled="true"]') || (element.closest('.cm-content') !== null) || isOutOfTabOrder(element);
}

/**
 * Whether a form field was taken out of keyboard navigation by its author.
 *
 * A field is focusable by default, so a negative `tabindex` on one says the user never types into it: the hidden
 * checkbox inside an Obsidian toggle, or the validation overlay obsidian-lib lays over a setting's control. Such a
 * field sits at the rect of a real control, so counting it would draw a second hint on that control and spend a
 * letter on nothing.
 *
 * @param element - The candidate control.
 * @returns Whether to skip it.
 */
function isOutOfTabOrder(element: HTMLElement): boolean {
  const isField = element.instanceOf(HTMLInputElement) || element.instanceOf(HTMLSelectElement) || element.instanceOf(HTMLTextAreaElement);
  return isField && (element.tabIndex < 0 || element.closest('.checkbox-container') !== null);
}
