import {
  afterEach,
  describe,
  expect,
  it
} from 'vitest';

import { setBodyHtml } from '../test-helpers/set-body-html.test.helper.ts';
import {
  doesBoxIntersectAll,
  isElementInView
} from './visibility.ts';

function box(left: number, top: number, right: number, bottom: number): DOMRect {
  return DOMRect.fromRect({ height: bottom - top, width: right - left, x: left, y: top });
}

function getButton(): HTMLButtonElement {
  const button = document.querySelector('button');
  if (button === null) {
    throw new Error('No button.');
  }
  return button;
}

function setBox(selector: string, rect: DOMRect): void {
  const element = document.querySelector(selector);
  if (element === null) {
    throw new Error(`No ${selector}.`);
  }
  element.getBoundingClientRect = (): DOMRect => rect;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('doesBoxIntersectAll', () => {
  it('needs some area inside every clipping box', () => {
    expect(doesBoxIntersectAll(box(10, 10, 20, 20), [])).toBe(true);
    expect(doesBoxIntersectAll(box(10, 10, 20, 20), [box(0, 0, 100, 100), box(15, 15, 50, 50)])).toBe(true);
    expect(doesBoxIntersectAll(box(10, 10, 20, 20), [box(0, 0, 100, 100), box(30, 30, 50, 50)])).toBe(false);
  });

  it('does not count a shared edge', () => {
    expect(doesBoxIntersectAll(box(10, 100, 20, 120), [box(0, 0, 100, 100)])).toBe(false);
    expect(doesBoxIntersectAll(box(10, 99, 20, 120), [box(0, 0, 100, 100)])).toBe(true);
  });
});

describe('isElementInView', () => {
  it('is false for a control scrolled past the bottom of its scroll container', () => {
    setBodyHtml('<div class="modal" style="overflow: hidden"><div class="content" style="overflow-y: auto"><div><button>Go</button></div></div></div>');
    setBox('.modal', box(100, 100, 700, 600));
    setBox('.content', box(100, 150, 700, 550));
    setBox('button', box(600, 560, 640, 580));
    expect(isElementInView(getButton())).toBe(false);

    setBox('button', box(600, 540, 640, 560));
    expect(isElementInView(getButton())).toBe(true);
  });

  it('ignores an ancestor that does not clip, and clips by the window', () => {
    setBodyHtml('<div class="plain"><button>Go</button></div>');
    setBox('.plain', box(0, 0, 10, 10));
    setBox('button', box(50, 50, 90, 70));
    expect(isElementInView(getButton())).toBe(true);

    setBox('button', box(50, window.innerHeight + 10, 90, window.innerHeight + 30));
    expect(isElementInView(getButton())).toBe(false);
  });
});
