// A music app shares a link in "url" or inside the text, for example "Song by Artist https://open.spotify.com/...".
export function sharedInput(params: URLSearchParams): string | null {
  const values = ["url", "text", "title"].map((name) => params.get(name)?.trim() ?? "");
  for (const value of values) {
    const link = value.match(/https?:\/\/\S+/)?.[0];
    if (link) return link.replace(/[.,;:!?)\]}'"]+$/, "");
  }
  // No link: return the text, so that the page shows "Link not supported".
  return values.find((value) => value) ?? null;
}
