"use strict";

/**
 * Resolve raw input to a full URL: exact URL, bare domain, or search query.
 * @param {string} input
 * @param {string} template Search template containing %s
 * @returns {string}
 */
function search(input, template) {
  try {
    return new URL(input).toString();
  } catch {
    // not a full URL
  }

  try {
    const url = new URL(`http://${input}`);
    if (url.hostname.includes(".")) return url.toString();
  } catch {
    // not a bare domain
  }

  return template.replace("%s", encodeURIComponent(input));
}
