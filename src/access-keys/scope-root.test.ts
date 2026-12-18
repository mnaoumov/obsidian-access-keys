import {
  afterEach,
  describe,
  expect,
  it
} from 'vitest';

import { setBodyHtml } from '../test-helpers/set-body-html.test.helper.ts';
import { findAccessKeyScope } from './scope-root.ts';

afterEach(() => {
  document.body.replaceChildren();
});

describe('findAccessKeyScope', () => {
  it('picks the topmost menu over a modal', () => {
    setBodyHtml(`
      <div class="modal-container"><div class="modal" id="modal"></div></div>
      <div class="menu" id="menu1"></div>
      <div class="menu" id="menu2"></div>
    `);
    expect(findAccessKeyScope(document)).toStrictEqual({ area: 'menu', root: document.querySelector('#menu2') });
  });

  it('picks the topmost modal, or its container when it has no modal element', () => {
    setBodyHtml(`
      <div class="modal-container"><div class="modal" id="first"></div></div>
      <div class="modal-container"><div class="modal" id="second"></div></div>
    `);
    expect(findAccessKeyScope(document)).toStrictEqual({ area: 'modal', root: document.querySelector('#second') });

    setBodyHtml('<div class="modal-container" id="bare"></div>');
    expect(findAccessKeyScope(document)).toStrictEqual({ area: 'modal', root: document.querySelector('#bare') });
  });

  it('picks a modal in a window of its own, which has no container, unless a modal was opened on top of it', () => {
    setBodyHtml('<div class="titlebar"></div><div class="modal mod-settings" id="settings"></div>');
    expect(findAccessKeyScope(document)).toStrictEqual({ area: 'modal', root: document.querySelector('#settings') });

    setBodyHtml('<div class="modal mod-settings"></div><div class="modal-container"><div class="modal" id="confirm"></div></div>');
    expect(findAccessKeyScope(document)).toStrictEqual({ area: 'modal', root: document.querySelector('#confirm') });
  });

  it('picks the leaf or popover holding the focus, else the active leaf', () => {
    setBodyHtml(`
      <div class="workspace-leaf mod-active" id="active"></div>
      <div class="workspace-leaf" id="sidebar"><input id="search"></div>
      <div class="popover" id="popover"><button id="inside">Go</button></div>
    `);
    document.querySelector<HTMLElement>('#search')?.focus();
    expect(findAccessKeyScope(document)).toStrictEqual({ area: 'workspace', root: document.querySelector('#sidebar') });

    document.querySelector<HTMLElement>('#inside')?.focus();
    expect(findAccessKeyScope(document)).toStrictEqual({ area: 'workspace', root: document.querySelector('#popover') });

    document.querySelector<HTMLElement>('#inside')?.blur();
    expect(findAccessKeyScope(document)).toStrictEqual({ area: 'workspace', root: document.querySelector('#active') });
  });

  it('finds nothing in an empty document', () => {
    expect(findAccessKeyScope(document)).toBeNull();
  });
});
