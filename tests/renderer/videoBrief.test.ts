import { describe, expect, it } from "vitest";
import { EMPTY_BRIEF, briefProblem, composeBrief, themesFor } from "../../src/renderer/views/video/brief";

const filled = { ...EMPTY_BRIEF, what: "Un cubo 3D que gira y se vuelve el logo" };

describe("the video form's message", () => {
  it("opens with the kind, so the assistant knows it is decided", () => {
    expect(composeBrief(filled).split("\n")[0]).toBe("Tipo de video: animado, hecho con código (gráficos dibujados, no filmado)");
    expect(composeBrief({ ...filled, kind: "generated" }).split("\n")[0]).toBe("Tipo de video: generado con IA (imagen realista, como filmada)");
  });

  it("carries every answer and leaves out the empty optional ones", () => {
    const message = composeBrief({ ...filled, seconds: 12, shape: "9:16" });

    expect(message).toContain("Qué debe mostrar: Un cubo 3D que gira y se vuelve el logo");
    expect(message).toContain("Duración: 12 s");
    expect(message).toContain("Formato: 9:16");
    expect(message).toContain("Locución: ninguna");
    expect(message).not.toContain("Textos en pantalla");
    expect(message).not.toContain("Marca:");
  });

  it("lists the on-screen words one by one, exactly as written, and the voice word for word", () => {
    const message = composeBrief({ ...filled, texts: "  Año nuevo  \n\nOferta: 20 %\n", brand: " Café Sol ", voice: "Hola, bienvenidos." });

    expect(message).toContain("Textos en pantalla, exactos y en este orden:\n- Año nuevo\n- Oferta: 20 %");
    expect(message).toContain("Marca: Café Sol");
    expect(message).toContain("Locución, con estas palabras exactas: Hola, bienvenidos.");
  });

  it("says whether there is background music, in the user's words", () => {
    expect(composeBrief(filled)).toContain("Música: ninguna");
    expect(composeBrief({ ...filled, music: "  pop alegre con guitarra " })).toContain("Música: pop alegre con guitarra");
  });

  it("is refused while nothing is said about what it shows, or for a length the video cannot have", () => {
    expect(briefProblem(EMPTY_BRIEF)).toMatch(/qué debe mostrar/);
    expect(briefProblem({ ...filled, seconds: 31 })).toMatch(/entre 3 y 30/);
    expect(briefProblem({ ...filled, seconds: Number.NaN })).toMatch(/entre 3 y 30/);
    expect(briefProblem(filled)).toBeNull();
  });
});

describe("the video form's theme", () => {
  it("is left out when none is picked", () => {
    expect(composeBrief(filled)).not.toMatch(/Tema:|Estilo visual:/);
  });

  it("names the theme for an animated video, by the key the assistant reads it with", () => {
    expect(composeBrief({ ...filled, theme: "blocks" })).toContain("Tema: Bloques (blocks)");
    expect(composeBrief({ ...filled, theme: "neon" })).toContain("Tema: Neón retro (neon)");
    expect(composeBrief({ ...filled, theme: "brand" })).toContain("Tema: Redes sociales (brand)");
  });

  it("puts the look into words for a generated video, which is told its style in the prompt", () => {
    const message = composeBrief({ ...filled, kind: "generated", theme: "anime" });

    expect(message).toContain("Estilo visual: Japanese anime style, cel-shaded flat colours");
    expect(message).toContain("(tema Anime)");
    expect(message).not.toContain("Tema: Anime");
  });

  it("offers the brand theme only for animated videos", () => {
    expect(themesFor("animated").map((item) => item.theme)).toContain("brand");
    expect(themesFor("generated").map((item) => item.theme)).not.toContain("brand");
    expect(composeBrief({ ...filled, kind: "generated", theme: "brand" })).not.toMatch(/Tema:|Estilo visual:/);
  });
});
