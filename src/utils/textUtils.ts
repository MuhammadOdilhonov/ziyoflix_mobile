/**
 * Strip HTML tags, inline base64 data URIs, scripts/styles, and decode common entities
 * so very large rich-HTML news payloads never freeze or crash React Native <Text>.
 */
export function sanitizeHtmlText(raw?: string | null, maxLength = 4000): string {
  if (!raw) return '';
  let text = String(raw);

  // Drop huge embedded base64 blobs before running heavy layout regexes
  if (text.length > 20000) {
    text = text.replace(/data:image\/[a-zA-Z+.-]+;base64,[A-Za-z0-9+/=]+/gi, '');
  }

  text = text
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<img[^>]*>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (maxLength > 0 && text.length > maxLength) {
    return `${text.slice(0, maxLength).trimEnd()}...`;
  }
  return text;
}
