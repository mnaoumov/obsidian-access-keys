import {
  afterEach,
  describe,
  expect,
  it
} from 'vitest';

import { setBodyHtml } from '../test-helpers/set-body-html.test.helper.ts';
import {
  doesBoxIntersectAll,
  isElementInView,
  isElementSeen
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

/**
 * Gives the document the hit test jsdom lacks: the element drawn on top at a point.
 *
 * @param getHit - What is on top at a point.
 * @returns The points asked about.
 */
function stubElementFromPoint(getHit: (x: number, y: number) => Element | null): (readonly [number, number])[] {
  const points: (readonly [number, number])[] = [];
  document.elementFromPoint = (x: number, y: number): Element | null => {
    points.push([x, y]);
    return getHit(x, y);
  };
  return points;
}

afterEach(() => {
  document.body.replaceChildren();
  Reflect.deleteProperty(document, 'elementFromPoint');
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

describe('isElementSeen', () => {
  it('is true for a control on top, and hit tests only the part the window shows', () => {
    setBodyHtml('<button>Go</button>');
    setBox('button', box(-40, 10, 40, 30));
    const points = stubElementFromPoint(() => getButton());
    expect(isElementSeen(getButton())).toBe(true);
    expect(points).toStrictEqual([[20, 20]]);
  });

  it('is false for a control with no size, a transparent one and one with visibility hidden', () => {
    setBodyHtml('<div class="faded"><button>Go</button></div>');
    stubElementFromPoint(() => getButton());
    setBox('button', box(10, 10, 10, 30));
    expect(isElementSeen(getButton())).toBe(false);

    setBox('button', box(10, 10, 50, 30));
    expect(isElementSeen(getButton())).toBe(true);
    document.querySelector<HTMLElement>('.faded')?.setCssStyles({ opacity: '0' });
    expect(isElementSeen(getButton())).toBe(false);

    document.querySelector<HTMLElement>('.faded')?.setCssStyles({ opacity: '0.4' });
    expect(isElementSeen(getButton())).toBe(true);
    getButton().setCssStyles({ visibility: 'hidden' });
    expect(isElementSeen(getButton())).toBe(false);
  });

  it('is false for a control something else covers, and true when any part of it shows', () => {
    setBodyHtml('<button>Go</button><div class="notice">Saved</div>');
    setBox('button', box(0, 0, 40, 40));
    const notice = document.querySelector('.notice');
    const points = stubElementFromPoint(() => notice);
    expect(isElementSeen(getButton())).toBe(false);
    expect(points).toStrictEqual([[20, 20], [10, 10], [30, 10], [10, 30], [30, 30]]);

    // The notice covers all but the bottom-right quarter.
    stubElementFromPoint((x, y) => (x > 20 && y > 20 ? getButton() : notice));
    expect(isElementSeen(getButton())).toBe(true);
  });

  it('counts a hit on an element inside the control, or on its parent through pointer-events: none', () => {
    setBodyHtml('<div class="row"><button><span class="icon"></span></button></div>');
    setBox('button', box(0, 0, 40, 40));
    stubElementFromPoint(() => document.querySelector('.icon'));
    expect(isElementSeen(getButton())).toBe(true);

    stubElementFromPoint(() => document.querySelector('.row'));
    expect(isElementSeen(getButton())).toBe(true);
  });

  it('does not hit test a control scrolled out of view, which keeps its letter', () => {
    setBodyHtml('<button>Go</button>');
    setBox('button', box(10, window.innerHeight + 10, 50, window.innerHeight + 30));
    const points = stubElementFromPoint(() => null);
    expect(isElementSeen(getButton())).toBe(true);
    expect(points).toStrictEqual([]);
  });
});
