import { describe, expect, it } from "vitest";
import { webUrl } from "./webUrl";

describe("webUrl", () => {
  it("keeps absolute URLs", () => {
    expect(webUrl("https://novelfire.net/book/x", "https://other.org")).toBe("https://novelfire.net/book/x");
  });
  it("resolves site paths against the source", () => {
    expect(webUrl("/title/abc", "https://mangadex.org")).toBe("https://mangadex.org/title/abc");
    expect(webUrl("/en/romance/x/list?title_no=1", "https://www.webtoons.com/")).toBe("https://www.webtoons.com/en/romance/x/list?title_no=1");
  });
  it("leaves a path alone when there is no base", () => {
    expect(webUrl("/title/abc", null)).toBe("/title/abc");
  });
});
