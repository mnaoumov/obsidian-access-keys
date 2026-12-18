import {
  describe,
  expect,
  it
} from 'vitest';

import {
  getEventDocument,
  isRelayedEvent
} from './event-document.ts';

function eventWithTarget(target: EventTarget | null): Event {
  const $event = new Event('keydown');
  Object.defineProperty($event, 'target', { get: () => target });
  return $event;
}

describe('getEventDocument', () => {
  it('takes the document of the element, the document or the window the event targets', () => {
    const fallbackDoc = document.implementation.createHTMLDocument();
    const otherDoc = document.implementation.createHTMLDocument();
    const element = otherDoc.createElement('div');
    otherDoc.body.append(element);
    expect(getEventDocument(eventWithTarget(element), fallbackDoc)).toBe(otherDoc);
    expect(getEventDocument(eventWithTarget(otherDoc), fallbackDoc)).toBe(otherDoc);
    expect(getEventDocument(eventWithTarget(window), fallbackDoc)).toBe(document);
  });

  it('falls back to the listening window\'s document when the target names none', () => {
    const fallbackDoc = document.implementation.createHTMLDocument();
    expect(getEventDocument(eventWithTarget(null), fallbackDoc)).toBe(fallbackDoc);
    expect(getEventDocument(eventWithTarget(new EventTarget()), fallbackDoc)).toBe(fallbackDoc);
  });
});

describe('isRelayedEvent', () => {
  it('reads the mark Obsidian puts on a copy relayed to the main window', () => {
    const $event = new Event('keydown');
    expect(isRelayedEvent($event)).toBe(false);
    Object.defineProperty($event, 'isRelayed', { value: true });
    expect(isRelayedEvent($event)).toBe(true);
  });
});
