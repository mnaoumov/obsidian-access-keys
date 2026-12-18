/**
 * Where an access key acts.
 */
export type AccessKeyArea = 'menu' | 'modal' | 'workspace';

/**
 * The element whose controls an access key reaches, and the area it belongs to.
 */
export interface AccessKeyScope {
  /**
   * The area, which decides the settings that apply and whether hotkeys win.
   */
  readonly area: AccessKeyArea;

  /**
   * The element whose controls are reachable.
   */
  readonly root: HTMLElement;
}

/**
 * Finds what an access key acts on: the topmost open menu, else the topmost open modal (Settings included, in the main
 * window or in a window of its own), else the
 * workspace leaf or popover that holds the focus, else the active leaf.
 *
 * A menu wins over a modal because a menu opened from a modal sits on top of it.
 *
 * @param doc - The document of the window the key was pressed in.
 * @returns The scope, or `null` when there is nothing to act on.
 */
export function findAccessKeyScope(doc: Document): AccessKeyScope | null {
  const menu = lastOf(doc.body.querySelectorAll<HTMLElement>(':scope > .menu'));
  if (menu) {
    return { area: 'menu', root: menu };
  }

  // A modal in a window of its own, such as Settings with "Open settings in new window" on, sits in the body with no
  // Container. A modal opened on top of it gets a container after it.
  const modalEl = lastOf(doc.body.querySelectorAll<HTMLElement>(':scope > .modal-container, :scope > .modal'));
  if (modalEl) {
    return { area: 'modal', root: modalEl.matches('.modal') ? modalEl : modalEl.querySelector<HTMLElement>('.modal') ?? modalEl };
  }

  const focused = doc.activeElement;
  const focusedRoot = focused?.closest<HTMLElement>('.popover, .workspace-leaf') ?? null;
  const root = focusedRoot ?? doc.querySelector<HTMLElement>('.workspace-leaf.mod-active');
  return root ? { area: 'workspace', root } : null;
}

function lastOf(elements: NodeListOf<HTMLElement>): HTMLElement | null {
  return [...elements].at(-1) ?? null;
}
