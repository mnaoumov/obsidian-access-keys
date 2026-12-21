import {
  describe,
  expect,
  it,
  vi
} from 'vitest';

import type { AssignedAccessKeyControl } from './activation.ts';
import type { AccessKeyControlKind } from './controls.ts';

import { setBodyHtml } from '../test-helpers/set-body-html.test.helper.ts';
import {
  activateAccessKey,
  activateControl,
  revealControl
} from './activation.ts';

function attach<T extends HTMLElement>(element: T): T {
  document.body.append(element);
  return element;
}

function control(element: HTMLElement, kind: AccessKeyControlKind, key = 'a'): AssignedAccessKeyControl {
  return { element, explicitKey: null, key, kind, label: '' };
}

function isInView(): boolean {
  return true;
}

describe('activateAccessKey', () => {
  it('activates the one control a key names', () => {
    const button = attach(document.createElement('button'));
    const onClick = vi.fn();
    button.addEventListener('click', onClick);
    const result = activateAccessKey({ activeElement: null, controls: [control(button, 'button', 'o')], isInView, key: 'o' });
    expect(result?.control.element).toBe(button);
    expect(result?.outcome).toBe('activated');
    expect(onClick).toHaveBeenCalledOnce();
    button.remove();
  });

  it('returns null for a key no control has', () => {
    expect(activateAccessKey({ activeElement: null, controls: [], isInView, key: 'z' })).toBeNull();
  });

  it('cycles the focus through the controls sharing a key, without activating them', () => {
    const first = attach(document.createElement('button'));
    const second = attach(document.createElement('button'));
    const onClick = vi.fn();
    first.addEventListener('click', onClick);
    second.addEventListener('click', onClick);
    const controls = [control(first, 'button'), control(second, 'button')];

    expect(activateAccessKey({ activeElement: null, controls, isInView, key: 'a' })?.control.element).toBe(first);
    expect(document.activeElement).toBe(first);
    expect(activateAccessKey({ activeElement: first, controls, isInView, key: 'a' })?.control.element).toBe(second);
    expect(activateAccessKey({ activeElement: second, controls, isInView, key: 'a' })?.control.element).toBe(first);
    expect(onClick).not.toHaveBeenCalled();
    first.remove();
    second.remove();
  });

  it('only scrolls a control out of view into view, so the next press acts on it in view', () => {
    const button = attach(document.createElement('button'));
    const onClick = vi.fn();
    button.addEventListener('click', onClick);
    const scrollIntoView = vi.fn();
    button.scrollIntoView = scrollIntoView;
    const controls = [control(button, 'button', 'o')];

    const result = activateAccessKey({ activeElement: null, controls, isInView: () => false, key: 'o' });
    expect(result?.outcome).toBe('revealed');
    expect(onClick).not.toHaveBeenCalled();
    expect(scrollIntoView).toHaveBeenCalledOnce();

    expect(activateAccessKey({ activeElement: null, controls, isInView, key: 'o' })?.outcome).toBe('activated');
    expect(onClick).toHaveBeenCalledOnce();
    button.remove();
  });

  it('moves the focus to a shared key\'s control even out of view, since a focus changes nothing', () => {
    const first = attach(document.createElement('button'));
    const second = attach(document.createElement('button'));
    const result = activateAccessKey({ activeElement: null, controls: [control(first, 'button'), control(second, 'button')], isInView: () => false, key: 'a' });
    expect(result?.outcome).toBe('focused');
    expect(document.activeElement).toBe(first);
    first.remove();
    second.remove();
  });
});

describe('revealControl', () => {
  it('scrolls the control to the middle and flashes its settings row for a moment', () => {
    vi.useFakeTimers();
    try {
      setBodyHtml('<div class="setting-item"><div class="setting-item-control"><button>Go</button></div></div>');
      const button = document.querySelector('button');
      const rowEl = document.querySelector('.setting-item');
      if (button === null || rowEl === null) {
        throw new Error('No row.');
      }
      const scrollIntoView = vi.fn();
      button.scrollIntoView = scrollIntoView;
      revealControl(button);
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'instant', block: 'center', inline: 'nearest' });
      expect(rowEl.classList.contains('access-keys-flash')).toBe(true);
      vi.advanceTimersByTime(1000);
      expect(rowEl.classList.contains('access-keys-flash')).toBe(false);
    } finally {
      vi.useRealTimers();
      document.body.replaceChildren();
    }
  });

  it('flashes the control itself when it has no settings row', () => {
    const button = attach(document.createElement('button'));
    button.scrollIntoView = vi.fn();
    revealControl(button);
    expect(button.classList.contains('access-keys-flash')).toBe(true);
    button.remove();
  });
});

describe('activateControl', () => {
  it('toggles a checkbox', () => {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    activateControl(control(checkbox, 'checkbox'));
    expect(checkbox.checked).toBe(true);
  });

  it('focuses and selects a text field', () => {
    const input = attach(document.createElement('input'));
    input.value = 'text';
    activateControl(control(input, 'text'));
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toStrictEqual([0, 4]);
    input.remove();
  });

  it('focuses a text-like element that has no selection', () => {
    const div = attach(document.createElement('div'));
    div.tabIndex = 0;
    activateControl(control(div, 'text'));
    expect(document.activeElement).toBe(div);
    div.remove();
  });

  it('focuses a slider', () => {
    const slider = attach(document.createElement('input'));
    slider.type = 'range';
    activateControl(control(slider, 'slider'));
    expect(document.activeElement).toBe(slider);
    slider.remove();
  });

  it('focuses a dropdown and opens its picker where it can', () => {
    const select = attach(document.createElement('select'));
    const showPicker = vi.fn();
    select.showPicker = showPicker;
    activateControl(control(select, 'dropdown'));
    expect(document.activeElement).toBe(select);
    expect(showPicker).toHaveBeenCalledOnce();

    select.showPicker = (): void => {
      throw new Error('No user activation');
    };
    expect(() => {
      activateControl(control(select, 'dropdown'));
    }).not.toThrow();
    select.remove();
  });

  it('only focuses a dropdown-like element that is not a select', () => {
    const div = attach(document.createElement('div'));
    div.tabIndex = 0;
    activateControl(control(div, 'dropdown'));
    expect(document.activeElement).toBe(div);
    div.remove();
  });
});
