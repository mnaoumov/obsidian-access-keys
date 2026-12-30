/**
 * Tells what kind of HTML element an element is, by its tag name.
 *
 * It reads the name rather than `instanceof`, which before Obsidian `1.16.0` is false for an element of another window,
 * and `instanceOf` is deprecated since that version.
 *
 * @typeParam TagName - The tag name.
 * @param element - The element.
 * @param tagName - The tag name, in lower case.
 * @returns Whether the element has that tag.
 */
export function isHtmlTag<TagName extends keyof HTMLElementTagNameMap>(element: HTMLElement, tagName: TagName): element is HTMLElementTagNameMap[TagName] {
  return element.localName === tagName;
}
