import {
  describe,
  expect,
  it
} from 'vitest';

import { isHtmlTag } from './html-tag.ts';

describe('isHtmlTag', () => {
  it('tells an element by its tag', () => {
    const input = document.createElement('input');
    expect(isHtmlTag(input, 'input')).toBe(true);
    expect(isHtmlTag(input, 'select')).toBe(false);
  });

  it('tells an element of another window, which fails `instanceof` of this one', () => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const input = frame.contentDocument?.createElement('input');
    if (input === undefined) {
      throw new Error('No frame document.');
    }
    expect(input instanceof HTMLInputElement).toBe(false);
    expect(isHtmlTag(input, 'input')).toBe(true);
    frame.remove();
  });
});
