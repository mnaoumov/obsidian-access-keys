/**
 * One control and the key it got.
 *
 * @typeParam Candidate - The control type.
 */
export interface AccessKeyAssignment<Candidate extends AccessKeyCandidate> {
  /**
   * The control.
   */
  readonly candidate: Candidate;

  /**
   * Its key, or `null` when none was left for it.
   */
  readonly key: null | string;
}

/**
 * What letter assignment needs to know about one control.
 */
export interface AccessKeyCandidate {
  /**
   * The key its author chose through the `accesskey` attribute, or `null`.
   */
  readonly explicitKey: null | string;

  /**
   * The label the user reads for it.
   */
  readonly label: string;
}

/**
 * Parameters for {@link assignAccessKeys}.
 *
 * @typeParam Candidate - The control type.
 */
export interface AssignAccessKeysParams<Candidate extends AccessKeyCandidate> {
  /**
   * The controls, in document order. An earlier control wins a contested letter.
   */
  readonly candidates: readonly Candidate[];

  /**
   * Keys no control may take, such as the keys of Alt hotkeys in the workspace.
   */
  readonly reservedKeys: ReadonlySet<string>;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const KEY_CHARACTER_REGEXP = /^[a-z0-9]$/;
const KEY_CHARACTERS_REGEXP = /[a-z0-9]/g;

/**
 * Assigns each control a key, the Windows way: the author's explicit key first, then the first letter of the label,
 * then the first letter of a later word, then any letter of the label, then a digit.
 *
 * Each rule runs over every control before the next one, so a control whose first letter is free keeps it even when an
 * earlier control would have taken it as a fallback. Explicit keys may repeat, as they do in HTML; the dispatcher cycles
 * focus through repeats.
 *
 * @typeParam Candidate - The control type.
 * @param params - The controls and the reserved keys.
 * @returns Each control with its key, in the order given.
 */
export function assignAccessKeys<Candidate extends AccessKeyCandidate>(params: AssignAccessKeysParams<Candidate>): AccessKeyAssignment<Candidate>[] {
  const { candidates, reservedKeys } = params;
  const usedKeys = new Set(reservedKeys);
  const keys: (null | string)[] = candidates.map((candidate) => {
    const explicitKey = normalizeAccessKey(candidate.explicitKey);
    if (explicitKey === null || reservedKeys.has(explicitKey)) {
      return null;
    }
    usedKeys.add(explicitKey);
    return explicitKey;
  });

  const rules: ((label: string) => string[])[] = [
    (label): string[] => [label.charAt(0)],
    (label): string[] => label.split(/\s+/).slice(1).map((word) => word.charAt(0)),
    (label): string[] => label.match(KEY_CHARACTERS_REGEXP) ?? [],
    (): string[] => DIGITS
  ];

  for (const rule of rules) {
    for (const [index, candidate] of candidates.entries()) {
      if (keys[index] !== null) {
        continue;
      }
      const label = toKeyCharacters(candidate.label);
      const key = rule(label).find((character) => KEY_CHARACTER_REGEXP.test(character) && !usedKeys.has(character));
      if (key === undefined) {
        continue;
      }

      keys[index] = key;
      usedKeys.add(key);
    }
  }

  return candidates.map((candidate, index) => ({ candidate, key: keys[index] ?? null }));
}

/**
 * Normalizes a key to the one character an access key can be.
 *
 * @param key - A key as written, such as an `accesskey` attribute.
 * @returns The lower-case letter or digit, or `null` when the key is not one.
 */
export function normalizeAccessKey(key: null | string | undefined): null | string {
  const normalized = (key ?? '').trim().toLowerCase();
  return KEY_CHARACTER_REGEXP.test(normalized) ? normalized : null;
}

/**
 * Parses the reserved-keys setting.
 *
 * @param value - The setting, such as `fevwh` or `f, e, v`.
 * @returns The set of keys it names.
 */
export function parseReservedKeys(value: string): Set<string> {
  return new Set(value.toLowerCase().match(KEY_CHARACTERS_REGEXP));
}

function toKeyCharacters(label: string): string {
  // Words stay apart, every other character that cannot be a key goes, so `Save & close` reads `save close`.
  return label.toLowerCase().replaceAll(/[^a-z0-9\s]/g, '').trim();
}
