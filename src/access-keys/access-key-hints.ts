import type { AssignedAccessKeyControl } from './activation.ts';

const HINTS_CLASS = 'access-keys-hints';
const HINT_CLASS = 'access-keys-hint';

/**
 * Shows each control's key as a small badge at its top-left corner, while the access-key modifier is held.
 *
 * The badges live in one fixed layer appended to the document's body, so they never change the layout of the
 * controls they label and go away with one removal. They also go away when the window they are drawn in loses the
 * focus: a window Obsidian opens for a modal, such as Settings in its own window, relays its keys to the main window
 * but not its `blur`, so only a listener on that window itself sees it.
 */
export class AccessKeyHints {
  /**
   * Whether the badges are shown.
   *
   * @returns Whether a badge layer is in the document.
   */
  public get isShown(): boolean {
    return this.layerEl !== null;
  }

  private layerEl: HTMLElement | null = null;
  private layerWin: null | Window = null;

  /**
   * Removes the badges.
   */
  public hide(): void {
    this.layerWin?.removeEventListener('blur', this.onBlur);
    this.layerWin = null;
    this.layerEl?.remove();
    this.layerEl = null;
  }

  /**
   * Shows the badges, replacing any shown before.
   *
   * @param doc - The document to show them in.
   * @param controls - The controls and their keys.
   */
  public show(doc: Document, controls: readonly AssignedAccessKeyControl[]): void {
    this.hide();
    const layerEl = doc.win.createDiv();
    layerEl.className = HINTS_CLASS;
    for (const control of controls) {
      const rect = control.element.getBoundingClientRect();
      const hintEl = doc.win.createSpan();
      hintEl.className = HINT_CLASS;
      hintEl.textContent = control.key.toUpperCase();
      hintEl.style.setProperty('--access-keys-hint-left', `${String(rect.left)}px`);
      hintEl.style.setProperty('--access-keys-hint-top', `${String(rect.top)}px`);
      layerEl.append(hintEl);
    }
    doc.body.append(layerEl);
    this.layerEl = layerEl;
    this.layerWin = doc.win;
    this.layerWin.addEventListener('blur', this.onBlur);
  }

  private readonly onBlur = (): void => {
    this.hide();
  };
}
