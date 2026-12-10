import { describe, expect, it } from "vitest";
import { linkNames } from "../../src/renderer/views/chat/Markdown";

const files = [
  { project: "test_video", path: "la-espiga-reel-final.mp4", kind: "file" as const },
  { project: "test_video", path: "la-espiga-reel.mp4", kind: "file" as const },
  { project: "test_video", path: "out", kind: "folder" as const },
];

describe("a reply that names the files that were made", () => {
  it("links each name, plain or in code, to its project file", () => {
    const text = "Archivos:\n\n- la-espiga-reel-final.mp4\n- `la-espiga-reel.mp4`";

    const linked = linkNames(text, files);

    expect(linked).toContain("[la-espiga-reel-final.mp4](projectfile:test_video%2Fla-espiga-reel-final.mp4)");
    expect(linked).toContain("- [la-espiga-reel.mp4](projectfile:test_video%2Fla-espiga-reel.mp4)");
  });

  it("leaves alone names it was not told about, links already made and code blocks", () => {
    const text = "otro.mp4 y [la-espiga-reel.mp4](https://x.y)\n```\nla-espiga-reel.mp4\n```";

    expect(linkNames(text, files)).toBe(text);
  });

  it("does not cut a longer name short", () => {
    expect(linkNames("la-espiga-reel-final.mp4", files)).not.toContain("la-espiga-reel.mp4");
  });
});
