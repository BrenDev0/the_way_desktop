import { describe, expect, it } from "vitest";
import { EMPTY_BRIEF, briefProblem, composeBrief, prefillBrief, themesFor } from "../../src/renderer/views/video/brief";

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

  it("names the social theme for an animated video, by the key the assistant reads it with", () => {
    expect(composeBrief({ ...filled, theme: "brand" })).toContain("Tema: Redes sociales (brand)");
  });

  it("offers the social theme only for animated videos, and only the themes that still exist", () => {
    expect(themesFor("animated").map((item) => item.theme)).toEqual(["none", "brand"]);
    expect(themesFor("generated").map((item) => item.theme)).toEqual(["none"]);
    expect(composeBrief({ ...filled, kind: "generated", theme: "brand" })).not.toMatch(/Tema:|Estilo visual:/);
  });
});

describe("the form opened by the assistant", () => {
  it("is filled with what the user said and nothing else", () => {
    const brief = prefillBrief({ kind: "animated", what: "Oferta 2x1 de mi panadería", shape: "9:16", social: true, texts: ["2x1 en conchas", " ", "Pide por WhatsApp"], brand: "La Espiga" });

    expect(brief).toMatchObject({ kind: "animated", what: "Oferta 2x1 de mi panadería", shape: "9:16", theme: "brand", texts: "2x1 en conchas\nPide por WhatsApp", brand: "La Espiga", voice: "", music: "" });
    expect(brief.seconds).toBe(EMPTY_BRIEF.seconds);
  });

  it("falls back to the form's own start for anything missing or out of range", () => {
    expect(prefillBrief({})).toEqual({ ...EMPTY_BRIEF, kind: "animated" });
    expect(prefillBrief({ seconds: 90, shape: "4:3", social: true, kind: "generated" })).toMatchObject({ seconds: 10, shape: "16:9", theme: "none", kind: "generated" });
    expect(prefillBrief({ seconds: 12.4 }).seconds).toBe(12);
  });
});

describe("the voiceover and the length", () => {
  it("must fit: about two words a second", () => {
    const voice = Array.from({ length: 37 }, () => "palabra").join(" ");

    expect(briefProblem({ ...filled, seconds: 10, voice })).toBe("La locución tiene 37 palabras, pero en 10 s caben unas 20. Acórtala o alarga el video.");
    expect(briefProblem({ ...filled, seconds: 20, voice })).toBeNull();
    expect(briefProblem({ ...filled, seconds: 10, voice: "Diciembre llegó a SLS. Veinte por ciento todo el mes." })).toBeNull();
  });
});
