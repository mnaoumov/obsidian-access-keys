/**
 * An event Obsidian copied from another window onto the main one.
 */
interface RelayedEvent extends Event {
  /**
   * Set by Obsidian on the copy it dispatches on the main window.
   */
  readonly isRelayed?: boolean;
}

/**
 * Finds the document an event happened in, which for a relayed event is not the listening window's.
 *
 * Every window Obsidian opens besides the main one (a popout of the workspace, or the window of a modal such as
 * Settings with "Open settings in new window" on) copies its key and mouse events onto the main window, marked
 * `isRelayed`. The copy's `target` is still the element in the window the key was pressed in.
 *
 * @param $event - The event.
 * @param fallbackDoc - The document of the window that listened, used when the target names none.
 * @returns The document of the event's target.
 */
export function getEventDocument($event: Event, fallbackDoc: Document): Document {
  const target = $event.target as null | Partial<Node> | Partial<Window>;
  if (target && 'nodeType' in target) {
    return (target as Node).ownerDocument ?? target as Document;
  }
  if (target && 'document' in target) {
    return target.document;
  }
  return fallbackDoc;
}

/**
 * Checks whether Obsidian copied an event onto the main window from another one.
 *
 * @param $event - The event.
 * @returns Whether it is a relayed copy.
 */
export function isRelayedEvent($event: Event): boolean {
  return ($event as RelayedEvent).isRelayed === true;
}
