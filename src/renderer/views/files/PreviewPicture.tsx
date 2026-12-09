import { useEffect, useState } from "react";

type Load = (project: string, path: string) => Promise<{ data: Uint8Array; contentType: string } | null>;

/** A picture from a project, loaded for an approval: the storyboard's shots. */
export function PreviewPicture({ project, path, load, className }: {
  project: string;
  path: string;
  load: Load;
  className: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let made: string | null = null;
    let cancelled = false;
    setUrl(null);
    setFailed(false);
    load(project, path).then(
      (found) => {
        if (cancelled) return;
        if (!found) return setFailed(true);
        made = URL.createObjectURL(new Blob([found.data.slice()], { type: found.contentType }));
        setUrl(made);
      },
      () => { if (!cancelled) setFailed(true); },
    );
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [project, path, load]);

  if (failed) return <p className={`${className} ${className}--missing`}>No se pudo cargar la imagen del guion ({path}).</p>;
  if (!url) return <p className={`${className} ${className}--loading`}>Cargando las imágenes del guion…</p>;
  return (
    <a href="#" className={className} title="Ver más grande" onClick={(event) => {
      event.preventDefault();
      event.currentTarget.classList.toggle(`${className}--large`);
    }}>
      <img src={url} alt="Una imagen por toma del guion" />
    </a>
  );
}
