/**
 * The picture an approval's text names. A storyboard's approval carries a line
 *   IMAGEN: .the_way/tasks/x-1a2b/storyboard.jpg
 * -- the sheet with a picture of every shot -- which is shown in its place, above the text.
 */

const LINE = /^IMAGEN: ([^/\n]+)\/(.+\.(?:jpe?g|png))[ \t]*(?:\r?\n|$)/im;

export function previewPicture(preview: string | null | undefined): {
  picture: { project: string; path: string } | null;
  text: string;
} {
  if (!preview) return { picture: null, text: preview ?? "" };
  const found = LINE.exec(preview);
  if (!found) return { picture: null, text: preview };
  return {
    picture: { project: found[1].trim(), path: found[2].trim() },
    text: preview.replace(found[0], "").replace(/^\n+/, ""),
  };
}
