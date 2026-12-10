export type VideoKind = "animated" | "generated";
export type VideoShape = "16:9" | "9:16" | "1:1";
export type VideoTheme = "none" | "blocks" | "anime" | "neon" | "brand";

export interface VideoBrief {
  kind: VideoKind;
  what: string;
  seconds: number;
  shape: VideoShape;
  theme: VideoTheme;
  texts: string;
  brand: string;
  voice: string;
  /** The background music in words; empty for none. */
  music: string;
}

export const MIN_SECONDS = 3;
export const MAX_SECONDS = 30;
export const MIN_WHAT_CHARS = 15;

export const KINDS: { kind: VideoKind; label: string; hint: string }[] = [
  { kind: "animated", label: "Video animado", hint: "Gráficos, 3D, textos animados, explicaciones, tarjetas de título. Texto exacto y sin costo de IA." },
  { kind: "generated", label: "Video con IA", hint: "Imagen realista como filmada: personas, lugares, productos. Cuesta más y tarda varios minutos." },
];

export const SHAPES: { shape: VideoShape; label: string; hint: string }[] = [
  { shape: "16:9", label: "Horizontal", hint: "16:9 · YouTube, web" },
  { shape: "9:16", label: "Vertical", hint: "9:16 · reels, stories, TikTok" },
  { shape: "1:1", label: "Cuadrado", hint: "1:1 · publicaciones" },
];

/** ai is the same look in words, for a generated video, which is told its style in the prompt. */
export const THEMES: { theme: VideoTheme; label: string; hint: string; ai: string; animatedOnly?: boolean }[] = [
  { theme: "none", label: "Sin tema", hint: "Estilo libre: AGENTIX decide el aspecto.", ai: "" },
  {
    theme: "blocks",
    label: "Bloques",
    hint: "Todo hecho de bloques de plástico brillantes: personas, calles, tiendas y objetos.",
    ai: "stop-motion animation made entirely of colourful glossy plastic toy bricks with visible studs, miniature set, soft studio light",
  },
  {
    theme: "anime",
    label: "Anime",
    hint: "Colores planos, contornos gruesos, personajes de ojos grandes, líneas de velocidad.",
    ai: "Japanese anime style, cel-shaded flat colours, bold ink outlines, dynamic angles, speed lines, vivid saturated sky",
  },
  {
    theme: "neon",
    label: "Neón retro",
    hint: "Noche synthwave: calles y figuras de neón, cuadrícula brillante, sol rayado.",
    ai: "retro 1980s synthwave style, neon pink and cyan glow, glowing grid horizon, striped sun, purple dusk sky",
  },
  {
    theme: "brand",
    label: "Redes sociales",
    hint: "Publicaciones para redes con los colores, el nombre y el logo de tu marca: ofertas, productos, consejos.",
    ai: "",
    animatedOnly: true,
  },
];

/** The themes the form offers for a kind: the brand theme draws motion graphics, so not for a filmed video. */
export function themesFor(kind: VideoKind) {
  return THEMES.filter((item) => kind === "animated" || !item.animatedOnly);
}

export const EMPTY_BRIEF: VideoBrief = {
  kind: "animated",
  what: "",
  seconds: 10,
  shape: "16:9",
  theme: "none",
  texts: "",
  brand: "",
  voice: "",
  music: "",
};

export function briefProblem(brief: VideoBrief): string | null {
  if (brief.what.trim().length < MIN_WHAT_CHARS) return "Cuéntale a AGENTIX qué debe mostrar el video, aunque sea en una frase completa.";
  if (!Number.isFinite(brief.seconds) || brief.seconds < MIN_SECONDS || brief.seconds > MAX_SECONDS) {
    return `La duración debe estar entre ${MIN_SECONDS} y ${MAX_SECONDS} segundos.`;
  }
  return null;
}

/** The message the form sends: the kind and every answer are in it, so the assistant starts the
 *  task without asking again. Optional lines are left out when empty. */
export function composeBrief(brief: VideoBrief): string {
  const kind = brief.kind === "animated"
    ? "animado, hecho con código (gráficos dibujados, no filmado)"
    : "generado con IA (imagen realista, como filmada)";
  const lines = [
    `Tipo de video: ${kind}`,
    `Qué debe mostrar: ${brief.what.trim()}`,
    `Duración: ${brief.seconds} s`,
    `Formato: ${brief.shape}`,
  ];
  const theme = THEMES.find((item) => item.theme === brief.theme);
  if (theme && theme.theme !== "none" && (brief.kind === "animated" || !theme.animatedOnly)) {
    lines.push(brief.kind === "animated" ? `Tema: ${theme.label} (${theme.theme})` : `Estilo visual: ${theme.ai} (tema ${theme.label})`);
  }
  const texts = brief.texts.split("\n").map((line) => line.trim()).filter(Boolean);
  if (texts.length) lines.push(`Textos en pantalla, exactos y en este orden:\n${texts.map((line) => `- ${line}`).join("\n")}`);
  if (brief.brand.trim()) lines.push(`Marca: ${brief.brand.trim()}`);
  lines.push(brief.voice.trim() ? `Locución, con estas palabras exactas: ${brief.voice.trim()}` : "Locución: ninguna");
  lines.push(brief.music.trim() ? `Música: ${brief.music.trim()}` : "Música: ninguna");
  return lines.join("\n");
}
