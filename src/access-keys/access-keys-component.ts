import type { App } from 'obsidian';

import { forEachWindow } from '@mnaoumov/obsidian-lib/components/all-windows-event-component';
import { ComponentEx } from '@mnaoumov/obsidian-lib/components/component-ex';

import type { PluginSettings } from '../plugin-settings.ts';
import type { AssignedAccessKeyControl } from './activation.ts';
import type { AccessKeyScope } from './scope-root.ts';

import { AccessKeyHints } from './access-key-hints.ts';
import { activateAccessKey } from './activation.ts';
import { collectAccessKeyControls } from './controls.ts';
import {
  getEventDocument,
  isRelayedEvent
} from './event-document.ts';
import { getHotkeyBoundAccessKeys } from './hotkey-keys.ts';
import {
  getAccessKeyFromEvent,
  isAccessKeyModifierPress,
  isAccessKeyModifierRelease
} from './key-matcher.ts';
import {
  assignAccessKeys,
  parseReservedKeys
} from './letter-assignment.ts';
import { getOutOfViewMessage } from './out-of-view-notice.ts';
import { findAccessKeyScope } from './scope-root.ts';

interface AccessKeysComponentConstructorParams {
  readonly app: App;
  readonly getSettings: () => PluginSettings;
  readonly isInView: (element: HTMLElement) => boolean;
  readonly isMacOS: boolean;
  readonly isVisible: (element: HTMLElement) => boolean;
  readonly showNotice: (message: string) => void;
}

/**
 * Listens for the access-key chord in every window, shows the hints while its modifier is held, and acts on the
 * control a key names.
 *
 * The listener runs in the capture phase on the window, after Obsidian's own keymap listener, which was registered
 * first. So a key Obsidian has already handled, such as a hotkey, arrives with `defaultPrevented` set and is left
 * alone.
 *
 * Obsidian copies the keys of every other window onto the main one, marked `isRelayed`. A window of the workspace has
 * a listener of its own, so its copy is skipped. A window Obsidian opens for a modal, such as Settings with "Open
 * settings in new window" on, has none, so its copy is acted on, in the document the key was pressed in.
 */
export class AccessKeysComponent extends ComponentEx {
  private readonly app: App;
  private readonly attachedWindows = new Set<Window>();
  private readonly getSettings: () => PluginSettings;
  private readonly hints = new AccessKeyHints();
  private readonly isInView: (element: HTMLElement) => boolean;
  private readonly isMacOS: boolean;
  private readonly isVisible: (element: HTMLElement) => boolean;
  private readonly showNotice: (message: string) => void;

  public constructor(params: AccessKeysComponentConstructorParams) {
    super();
    this.app = params.app;
    this.getSettings = params.getSettings;
    this.isInView = params.isInView;
    this.isMacOS = params.isMacOS;
    this.isVisible = params.isVisible;
    this.showNotice = params.showNotice;
  }

  /**
   * Lists the controls in a scope with the keys they get.
   *
   * @param scope - The scope.
   * @returns The controls that got a key, in document order.
   */
  public getAssignedControls(scope: AccessKeyScope): AssignedAccessKeyControl[] {
    const controls = collectAccessKeyControls(scope.root, this.isVisible);
    const reservedKeys = parseReservedKeys(this.getSettings().reservedKeys);
    if (scope.area === 'workspace') {
      for (const key of this.getHotkeyBoundKeys()) {
        reservedKeys.add(key);
      }
    }
    const assignedControls: AssignedAccessKeyControl[] = [];
    for (const { candidate, key } of assignAccessKeys({ candidates: controls, reservedKeys })) {
      if (key !== null) {
        assignedControls.push({ ...candidate, key });
      }
    }
    return assignedControls;
  }

  /**
   * Handles a key press in a window.
   *
   * @param $event - The keyboard event.
   * @param listenerDoc - The document of the window that listened.
   */
  public handleKeyDown($event: KeyboardEvent, listenerDoc: Document): void {
    const doc = getEventDocument($event, listenerDoc);
    if (isRelayedEvent($event) && doc.defaultView !== null && this.attachedWindows.has(doc.defaultView)) {
      return;
    }

    if ($event.defaultPrevented) {
      this.hints.hide();
      return;
    }

    if (isAccessKeyModifierPress($event, this.isMacOS)) {
      this.showHints(doc, $event.repeat);
      return;
    }

    const key = getAccessKeyFromEvent($event, this.isMacOS);
    this.hints.hide();
    if (key === null) {
      return;
    }

    const scope = this.findScope(doc);
    if (scope === null) {
      return;
    }

    const activation = activateAccessKey({
      activeElement: doc.activeElement,
      controls: this.getAssignedControls(scope),
      isInView: this.isInView,
      key
    });
    if (activation === null) {
      return;
    }
    if (activation.outcome === 'revealed') {
      this.showNotice(getOutOfViewMessage(activation.control, this.isMacOS));
    }

    $event.preventDefault();
    $event.stopPropagation();
  }

  /**
   * Handles a key release in a window.
   *
   * Releasing `Alt` with no letter in between moves the focus to the menu bar of a native window frame, as Windows
   * does. Electron does that only for a key the page left unhandled, so when the hints were shown the release is
   * marked handled, unless the `shouldAltOpenMenuBar` setting asks for the menu bar: a look at the hints then leaves
   * the focus where it was.
   *
   * @param $event - The keyboard event.
   */
  public handleKeyUp($event: KeyboardEvent): void {
    if (!isAccessKeyModifierRelease($event, this.isMacOS)) {
      return;
    }
    const wereHintsShown = this.hints.isShown;
    this.hints.hide();
    if (wereHintsShown && !this.getSettings().shouldAltOpenMenuBar) {
      $event.preventDefault();
    }
  }

  public override onload(): void {
    super.onload();
    forEachWindow({
      app: this.app,
      callback: (win) => this.attachToWindow(win),
      component: this
    });
    this.register(() => {
      this.hints.hide();
    });
  }

  private attachToWindow(win: Window): () => void {
    this.attachedWindows.add(win);
    const onKeyDown = ($event: KeyboardEvent): void => {
      this.handleKeyDown($event, win.document);
    };
    const onKeyUp = ($event: KeyboardEvent): void => {
      this.handleKeyUp($event);
    };
    const onHide = (): void => {
      this.hints.hide();
    };
    win.addEventListener('keydown', onKeyDown, { capture: true });
    win.addEventListener('keyup', onKeyUp, { capture: true });
    win.addEventListener('blur', onHide);
    win.addEventListener('mousedown', onHide, { capture: true });
    return () => {
      this.attachedWindows.delete(win);
      win.removeEventListener('keydown', onKeyDown, { capture: true });
      win.removeEventListener('keyup', onKeyUp, { capture: true });
      win.removeEventListener('blur', onHide);
      win.removeEventListener('mousedown', onHide, { capture: true });
    };
  }

  private findScope(doc: Document): AccessKeyScope | null {
    const scope = findAccessKeyScope(doc);
    if (scope === null) {
      return null;
    }
    const settings = this.getSettings();
    const isEnabled = {
      menu: settings.shouldEnableInMenus,
      modal: settings.shouldEnableInModals,
      workspace: settings.shouldEnableInWorkspace
    }[scope.area];
    return isEnabled ? scope : null;
  }

  private getHotkeyBoundKeys(): Set<string> {
    const hotkeyManager = this.app.hotkeyManager;
    if (!hotkeyManager.baked) {
      hotkeyManager.bake();
    }
    return getHotkeyBoundAccessKeys(hotkeyManager.bakedHotkeys, this.isMacOS);
  }

  private showHints(doc: Document, isRepeat: boolean): void {
    if (isRepeat && this.hints.isShown) {
      return;
    }
    const scope = this.getSettings().shouldShowHints ? this.findScope(doc) : null;
    if (scope === null) {
      this.hints.hide();
      return;
    }
    // A control scrolled out of view keeps its letter, but its badge would be drawn over whatever covers it.
    this.hints.show(doc, this.getAssignedControls(scope).filter((control) => this.isInView(control.element)));
  }
}
