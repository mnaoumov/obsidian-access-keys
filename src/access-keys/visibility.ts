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
  let { bottom, left, right, top } = box;
  for (const clipBox of clipBoxes) {
    left = Math.max(left, clipBox.left);
    top = Math.max(top, clipBox.top);
    right = Math.min(right, clipBox.right);
    bottom = Math.min(bottom, clipBox.bottom);
  }
  return left < right && top < bottom;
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
  const win = element.win;
  const clipBoxes: ScreenBox[] = [{ bottom: win.innerHeight, left: 0, right: win.innerWidth, top: 0 }];
  for (let ancestor = element.parentElement; ancestor !== null && ancestor !== element.doc.body; ancestor = ancestor.parentElement) {
    const style = win.getComputedStyle(ancestor);
    if (CLIPPING_OVERFLOWS.has(style.overflowX) || CLIPPING_OVERFLOWS.has(style.overflowY)) {
      clipBoxes.push(ancestor.getBoundingClientRect());
    }
  }
  return doesBoxIntersectAll(element.getBoundingClientRect(), clipBoxes);
}
