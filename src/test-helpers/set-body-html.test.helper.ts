/**
 * Replaces the test document's body with the given markup, parsed rather than written through `innerHTML`.
 *
 * @param html - The markup.
 */
export function setBodyHtml(html: string): void {
  document.body.replaceChildren(...new DOMParser().parseFromString(html, 'text/html').body.childNodes);
}
