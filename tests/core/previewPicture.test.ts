import { describe, expect, it } from "vitest";
import { previewPicture } from "../../src/core/files/previewPicture";

describe("previewPicture", () => {
  it("takes a storyboard's picture line out of the text and names the file", () => {
    const shown = previewPicture("GUION · Paseo\nIMAGEN: .the_way/tasks/video-332e/storyboard.jpg\n10 s · vertical 9:16");

    expect(shown.picture).toEqual({ project: ".the_way", path: "tasks/video-332e/storyboard.jpg" });
    expect(shown.text).toBe("GUION · Paseo\n10 s · vertical 9:16");
  });

  it("leaves any other approval's text as it is", () => {
    expect(previewPicture("Generar 2 imágenes")).toEqual({ picture: null, text: "Generar 2 imágenes" });
    expect(previewPicture("IMAGEN: Web/notes.txt")).toEqual({ picture: null, text: "IMAGEN: Web/notes.txt" });
    expect(previewPicture(null)).toEqual({ picture: null, text: "" });
  });
});
