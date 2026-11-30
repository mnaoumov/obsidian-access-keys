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
 * Finds what an access key acts on: the topmost open menu, else the topmost open modal (Settings included), else the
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

  const modalContainer = lastOf(doc.body.querySelectorAll<HTMLElement>(':scope > .modal-container'));
  if (modalContainer) {
    return { area: 'modal', root: modalContainer.querySelector<HTMLElement>('.modal') ?? modalContainer };
  }

  const focused = doc.activeElement;
  const focusedRoot = focused?.closest<HTMLElement>('.popover, .workspace-leaf') ?? null;
  const root = focusedRoot ?? doc.querySelector<HTMLElement>('.workspace-leaf.mod-active');
  return root ? { area: 'workspace', root } : null;
}

function lastOf(elements: NodeListOf<HTMLElement>): HTMLElement | undefined {
  return elements[elements.length - 1];
}
