export type VideoKind = "animated" | "generated";
export type VideoShape = "16:9" | "9:16" | "1:1";
export type VideoTheme = "none" | "brand";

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
/** A voice at a natural pace says about this many words a second (the server refuses a longer script). */
export const VOICE_WORDS_PER_SECOND = 2.2;

export function voiceRoom(seconds: number): number {
  return Math.max(0, Math.floor((seconds - 0.5) * VOICE_WORDS_PER_SECOND));
}

export const KINDS: { kind: VideoKind; label: string; hint: string }[] = [
  { kind: "animated", label: "Video animado", hint: "Gráficos, 3D, textos animados, explicaciones, tarjetas de título. Texto exacto y sin costo de IA." },
  { kind: "generated", label: "Video con IA", hint: "Imagen realista como filmada: personas, lugares, productos. Cuesta más y tarda varios minutos." },
];

export const SHAPES: { shape: VideoShape; label: string; hint: string }[] = [
  { shape: "16:9", label: "Horizontal", hint: "16:9 · YouTube, web" },
  { shape: "9:16", label: "Vertical", hint: "9:16 · reels, stories, TikTok" },
  { shape: "1:1", label: "Cuadrado", hint: "1:1 · publicaciones" },
];

export const THEMES: { theme: VideoTheme; label: string; hint: string; animatedOnly?: boolean }[] = [
  { theme: "none", label: "Sin tema", hint: "Estilo libre: AGENTIX decide el aspecto." },
  {
    theme: "brand",
    label: "Redes sociales",
    hint: "Publicaciones para redes con los colores, el nombre y el logo de tu marca: ofertas, productos, consejos.",
    animatedOnly: true,
  },
];

/** The themes the form offers for a kind: the social theme draws motion graphics, so not for a filmed video. */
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
  const spoken = brief.voice.split(/\s+/).filter(Boolean).length;
  if (spoken > voiceRoom(brief.seconds)) {
    return `La locución tiene ${spoken} palabras, pero en ${brief.seconds} s caben unas ${voiceRoom(brief.seconds)}. Acórtala o alarga el video.`;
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
  if (theme && theme.theme !== "none" && brief.kind === "animated") lines.push(`Tema: ${theme.label} (${theme.theme})`);
  const texts = brief.texts.split("\n").map((line) => line.trim()).filter(Boolean);
  if (texts.length) lines.push(`Textos en pantalla, exactos y en este orden:\n${texts.map((line) => `- ${line}`).join("\n")}`);
  if (brief.brand.trim()) lines.push(`Marca: ${brief.brand.trim()}`);
  lines.push(brief.voice.trim() ? `Locución, con estas palabras exactas: ${brief.voice.trim()}` : "Locución: ninguna");
  lines.push(brief.music.trim() ? `Música: ${brief.music.trim()}` : "Música: ninguna");
  return lines.join("\n");
}

const SHAPE_VALUES: VideoShape[] = ["16:9", "9:16", "1:1"];

/** The form filled in from what the assistant heard the user ask for: only what was said, the rest as the form starts. */
export function prefillBrief(args: Record<string, unknown>): VideoBrief {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const kind: VideoKind = args.kind === "generated" ? "generated" : "animated";
  const seconds = typeof args.seconds === "number" && args.seconds >= MIN_SECONDS && args.seconds <= MAX_SECONDS ? Math.round(args.seconds) : EMPTY_BRIEF.seconds;
  const shape = SHAPE_VALUES.find((value) => value === args.shape) ?? EMPTY_BRIEF.shape;
  const texts = Array.isArray(args.texts) ? args.texts.map(text).filter(Boolean).join("\n") : "";
  return {
    kind,
    what: text(args.what),
    seconds,
    shape,
    theme: args.social === true && kind === "animated" ? "brand" : "none",
    texts,
    brand: text(args.brand),
    voice: text(args.voice),
    music: text(args.music),
  };
}
