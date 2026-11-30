/**
 * The parts of a keyboard event the matcher reads, so tests can pass plain objects.
 */
export interface AccessKeyEventLike {
  readonly altKey: boolean;
  readonly code: string;
  readonly ctrlKey: boolean;
  readonly key: string;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}

const LETTER_CODE_REGEXP = /^Key(?<letter>[A-Z])$/;
const DIGIT_CODE_REGEXP = /^Digit(?<digit>\d)$/;

/**
 * Reads the access key an event asks for: Alt+key on Windows and Linux, Ctrl+Option+key on macOS, as Chromium does
 * for the HTML `accesskey` attribute.
 *
 * The key comes from the physical key (`code`), not from `key`, so a non-Latin keyboard layout and the characters
 * Option produces on macOS still name the Latin letter printed on the key.
 *
 * @param $event - The keyboard event.
 * @param isMacOS - Whether the app runs on macOS.
 * @returns The lower-case letter or the digit, or `null` when the event is not an access key.
 */
export function getAccessKeyFromEvent($event: AccessKeyEventLike, isMacOS: boolean): null | string {
  if (!hasAccessKeyModifiers($event, isMacOS)) {
    return null;
  }

  const letter = LETTER_CODE_REGEXP.exec($event.code)?.groups?.['letter'];
  return letter === undefined ? DIGIT_CODE_REGEXP.exec($event.code)?.groups?.['digit'] ?? null : letter.toLowerCase();
}

/**
 * Whether the event is the access-key modifier pressed on its own, which shows the hints.
 *
 * @param $event - The keyboard event.
 * @param isMacOS - Whether the app runs on macOS.
 * @returns Whether only the access-key modifiers are down and the key is one of them.
 */
export function isAccessKeyModifierPress($event: AccessKeyEventLike, isMacOS: boolean): boolean {
  if (!hasAccessKeyModifiers($event, isMacOS)) {
    return false;
  }

  return isMacOS ? $event.key === 'Alt' || $event.key === 'Control' : $event.key === 'Alt';
}

/**
 * Whether a released key ends the access-key chord, which hides the hints.
 *
 * @param $event - The keyboard event.
 * @param isMacOS - Whether the app runs on macOS.
 * @returns Whether the key is one of the access-key modifiers.
 */
export function isAccessKeyModifierRelease($event: AccessKeyEventLike, isMacOS: boolean): boolean {
  return $event.key === 'Alt' || (isMacOS && $event.key === 'Control');
}

function hasAccessKeyModifiers($event: AccessKeyEventLike, isMacOS: boolean): boolean {
  // On Windows, AltGr reports Ctrl+Alt, so Ctrl must be up there; on macOS, Ctrl+Option is the chord itself.
  return $event.altKey && !$event.metaKey && !$event.shiftKey && $event.ctrlKey === isMacOS;
}
