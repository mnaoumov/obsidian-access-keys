/**
 * A box on the screen, in the window's client coordinates.
 */
export interface ScreenBox {
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

const CLIPPING_OVERFLOWS = new Set(['auto', 'clip', 'hidden', 'overlay', 'scroll']);

/**
 * Whether a box overlaps every one of the clipping boxes, by more than a shared edge.
 *
 * @param box - The box.
 * @param clipBoxes - The boxes it is seen through.
 * @returns Whether some part of it is inside all of them.
 */
export function doesBoxIntersectAll(box: ScreenBox, clipBoxes: readonly ScreenBox[]): boolean {
  return !isBoxEmpty(intersectBoxes(box, clipBoxes));
}

/**
 * Whether a control can be seen where it is: its box overlaps the visible part of every scroll container above it
 * and of the window. A control in a modal or a Settings tab scrolled past it is out of view, though it is still
 * shown and still gets its letter.
 *
 * @param element - The control.
 * @returns Whether some part of it is in view.
 */
export function isElementInView(element: HTMLElement): boolean {
  return doesBoxIntersectAll(element.getBoundingClientRect(), getClipBoxes(element));
}

/**
 * The fractions of a box's width and height where `isBoxCovered` looks for the control: the middle, then
 * the middle of each quarter, so a control a notice covers only in part still counts as seen.
 */
const MIDDLE = 0.5;
const FIRST_QUARTER_MIDDLE = 0.25;
const LAST_QUARTER_MIDDLE = 0.75;
const HIT_TEST_POINTS: readonly (readonly [number, number])[] = [
  [MIDDLE, MIDDLE],
  [FIRST_QUARTER_MIDDLE, FIRST_QUARTER_MIDDLE],
  [LAST_QUARTER_MIDDLE, FIRST_QUARTER_MIDDLE],
  [FIRST_QUARTER_MIDDLE, LAST_QUARTER_MIDDLE],
  [LAST_QUARTER_MIDDLE, LAST_QUARTER_MIDDLE]
];

/**
 * Whether a control is drawn where the user can see it, if it is in view.
 *
 * A control is not seen when it has no size, when it or an ancestor is fully transparent, when it is
 * `visibility: hidden`, or when, in view, something else is drawn over all of it. A control scrolled out of view
 * still counts as seen: scrolling brings it back, so it keeps its letter, and {@link isElementInView} decides what its
 * key does.
 *
 * @param element - The control, already known to be laid out (Obsidian's `isShown()`).
 * @returns Whether to give it a letter.
 */
export function isElementSeen(element: HTMLElement): boolean {
  const box = element.getBoundingClientRect();
  if (isBoxEmpty(box) || isHiddenByStyle(element)) {
    return false;
  }
  const visibleBox = intersectBoxes(box, getClipBoxes(element));
  return isBoxEmpty(visibleBox) || !isBoxCovered(element, visibleBox);
}

function getClipBoxes(element: HTMLElement): ScreenBox[] {
  const win = element.win;
  const clipBoxes: ScreenBox[] = [{ bottom: win.innerHeight, left: 0, right: win.innerWidth, top: 0 }];
  for (let ancestor = element.parentElement; ancestor !== null && ancestor !== element.doc.body; ancestor = ancestor.parentElement) {
    const style = win.getComputedStyle(ancestor);
    if (CLIPPING_OVERFLOWS.has(style.overflowX) || CLIPPING_OVERFLOWS.has(style.overflowY)) {
      clipBoxes.push(ancestor.getBoundingClientRect());
    }
  }
  return clipBoxes;
}

function intersectBoxes(box: ScreenBox, clipBoxes: readonly ScreenBox[]): ScreenBox {
  let { bottom, left, right, top } = box;
  for (const clipBox of clipBoxes) {
    left = Math.max(left, clipBox.left);
    top = Math.max(top, clipBox.top);
    right = Math.min(right, clipBox.right);
    bottom = Math.min(bottom, clipBox.bottom);
  }
  return { bottom, left, right, top };
}

/**
 * Whether something is drawn over every part of a control the window shows, such as a notice over the view header's
 * buttons.
 *
 * Each test point of the control's visible part must land on the control, on an element inside it, or on one of its
 * ancestors: a control styled `pointer-events: none` lets the hit test through to its parent, and nothing is drawn over
 * it there. An element that takes no pointer events, such as the hint layer or a tooltip, is never the one hit, so it
 * never covers anything.
 *
 * @param element - The control, in view.
 * @param visibleBox - The part of it the window shows.
 * @returns Whether no test point lands on it.
 */
function isBoxCovered(element: HTMLElement, visibleBox: ScreenBox): boolean {
  const width = visibleBox.right - visibleBox.left;
  const height = visibleBox.bottom - visibleBox.top;
  return !HIT_TEST_POINTS.some(([xFraction, yFraction]) => {
    const hit = element.doc.elementFromPoint(visibleBox.left + width * xFraction, visibleBox.top + height * yFraction);
    return hit !== null && (element.contains(hit) || hit.contains(element));
  });
}

function isBoxEmpty(box: ScreenBox): boolean {
  return box.left >= box.right || box.top >= box.bottom;
}

function isHiddenByStyle(element: HTMLElement): boolean {
  const win = element.win;
  if (win.getComputedStyle(element).visibility !== 'visible') {
    return true;
  }
  for (let current: HTMLElement | null = element; current !== null; current = current.parentElement) {
    if (win.getComputedStyle(current).opacity === '0') {
      return true;
    }
  }
  return false;
}
