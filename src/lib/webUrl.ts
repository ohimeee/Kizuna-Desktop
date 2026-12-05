/**
 * The web address of a stored title or chapter URL. Novel plugins store absolute URLs; manga
 * plugins store the site's paths ("/title/…"), which resolve against the source's baseUrl.
 */
export function webUrl(url: string, baseUrl?: string | null): string {
  try {
    return new URL(url, baseUrl || undefined).href;
  } catch {
    return url;
  }
}
