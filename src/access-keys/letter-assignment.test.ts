import {
  describe,
  expect,
  it
} from 'vitest';

import type {
  AccessKeyCandidate,
  AssignAccessKeysParams
} from './letter-assignment.ts';

import {
  assignAccessKeys,
  normalizeAccessKey,
  parseReservedKeys
} from './letter-assignment.ts';

function keysOf(params: AssignAccessKeysParams<AccessKeyCandidate>): (null | string)[] {
  return assignAccessKeys(params).map((assignment) => assignment.key);
}

function labels(...values: string[]): AccessKeyCandidate[] {
  return values.map((label) => ({ explicitKey: null, label }));
}

describe('assignAccessKeys', () => {
  it('gives each control the first letter of its label', () => {
    expect(keysOf({ candidates: labels('OK', 'Cancel', 'Apply'), reservedKeys: new Set() })).toStrictEqual(['o', 'c', 'a']);
  });

  it('falls back to a later word, then any letter, then a digit', () => {
    const keys = keysOf({ candidates: labels('Save', 'Save as', 'Sa', 'S', ''), reservedKeys: new Set() });
    expect(keys).toStrictEqual(['s', 'a', '1', '2', '3']);
  });

  it('lets a later control keep its first letter over an earlier control\'s fallback', () => {
    expect(keysOf({ candidates: labels('Open', 'Options', 'Print'), reservedKeys: new Set() })).toStrictEqual(['o', 't', 'p']);
  });

  it('honours explicit keys first, repeats included, and skips reserved ones', () => {
    const keys = keysOf({
      candidates: [
        { explicitKey: 'X', label: 'Close' },
        { explicitKey: 'x', label: 'Exit' },
        { explicitKey: 'f', label: 'File' },
        { explicitKey: null, label: 'Copy' }
      ],
      reservedKeys: new Set(['f'])
    });
    expect(keys).toStrictEqual(['x', 'x', 'i', 'c']);
  });

  it('strips characters that cannot be keys and leaves a control without one when all are taken', () => {
    const candidates = labels('Save & close', 'Ш');
    const reservedKeys = new Set('1234567890');
    expect(keysOf({ candidates, reservedKeys })).toStrictEqual(['s', null]);
  });
});

describe('normalizeAccessKey', () => {
  it('keeps one letter or digit, lower-cased', () => {
    expect(normalizeAccessKey(' A ')).toBe('a');
    expect(normalizeAccessKey('7')).toBe('7');
    expect(normalizeAccessKey('ab')).toBeNull();
    expect(normalizeAccessKey('')).toBeNull();
    expect(normalizeAccessKey(null)).toBeNull();
    expect(normalizeAccessKey(undefined)).toBeNull();
  });
});

describe('parseReservedKeys', () => {
  it('reads every letter and digit of the setting', () => {
    expect([...parseReservedKeys('F, e;V 1')]).toStrictEqual(['f', 'e', 'v', '1']);
  });
});
