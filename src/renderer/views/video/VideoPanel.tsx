import { useEffect, useRef, useState } from "react";
import {
  EMPTY_BRIEF,
  KINDS,
  MAX_SECONDS,
  MIN_SECONDS,
  SHAPES,
  themesFor,
  briefProblem,
  composeBrief,
  type VideoBrief,
} from "./brief";
import "./video.css";

interface Props {
  /** what the assistant already heard the user ask for; the form starts empty without it */
  initial?: VideoBrief;
  /** the assistant is on a turn: the brief would not go, so it waits */
  busy: boolean;
  onSubmit: (message: string) => void;
  onClose: () => void;
}

export function VideoPanel({ initial, busy, onSubmit, onClose }: Props) {
  const [brief, setBrief] = useState<VideoBrief>(initial ?? EMPTY_BRIEF);
  const [shown, setShown] = useState(false);
  const first = useRef<HTMLTextAreaElement>(null);
  const problem = briefProblem(brief);
  const set = <K extends keyof VideoBrief>(key: K, value: VideoBrief[K]) => setBrief((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    first.current?.focus();
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  const submit = () => {
    setShown(true);
    if (problem || busy) return;
    onSubmit(composeBrief(brief));
  };

  return (
    <div className="approval" role="dialog" aria-modal="true" aria-labelledby="video-title">
      <div className="approval__panel connection-card">
        <div className="card-heading"><span>NUEVO VIDEO</span><span className="card-heading__accent">● AGENTIX LO HACE EN SEGUNDO PLANO</span></div>
        <h2 id="video-title">¿Qué video quieres?</h2>

        <fieldset className="approval__choice">
          <legend>TIPO</legend>
          <div className="approval__options" role="radiogroup">
            {KINDS.map(({ kind, label, hint }) => (
              <label key={kind} className={brief.kind === kind ? "approval__option approval__option--on" : "approval__option"}>
                <input type="radio" name="video-kind" value={kind} checked={brief.kind === kind} onChange={() => set("kind", kind)} />
                <span className="approval__option-label">{label}</span>
                <span className="approval__option-hint">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="approval__choice">
          <legend>TEMA</legend>
          <div className="approval__options" role="radiogroup">
            {themesFor(brief.kind).map(({ theme, label, hint }) => (
              <label key={theme} className={brief.theme === theme ? "approval__option approval__option--on" : "approval__option"}>
                <input type="radio" name="video-theme" value={theme} checked={brief.theme === theme} onChange={() => set("theme", theme)} />
                <span className="approval__option-label">{label}</span>
                <span className="approval__option-hint">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="video__field">
          <label htmlFor="video-what">QUÉ DEBE MOSTRAR</label>
          <textarea
            id="video-what"
            ref={first}
            rows={4}
            value={brief.what}
            onChange={(event) => set("what", event.target.value)}
            placeholder={brief.kind === "animated"
              ? "Ej.: un cubo 3D que gira y se convierte en el logo, con el título entrando desde abajo y un cierre con el sitio web."
              : "Ej.: una cafetería al amanecer, la cámara avanza hacia el mostrador donde una barista sirve un café."}
          />
        </div>

        <fieldset className="approval__choice">
          <legend>FORMATO</legend>
          <div className="approval__options" role="radiogroup">
            {SHAPES.map(({ shape, label, hint }) => (
              <label key={shape} className={brief.shape === shape ? "approval__option approval__option--on" : "approval__option"}>
                <input type="radio" name="video-shape" value={shape} checked={brief.shape === shape} onChange={() => set("shape", shape)} />
                <span className="approval__option-label">{label}</span>
                <span className="approval__option-hint">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="video__row">
          <div className="video__field">
            <label htmlFor="video-seconds">DURACIÓN (SEGUNDOS)</label>
            <input
              id="video-seconds"
              type="number"
              min={MIN_SECONDS}
              max={MAX_SECONDS}
              value={Number.isNaN(brief.seconds) ? "" : brief.seconds}
              onChange={(event) => set("seconds", event.target.valueAsNumber)}
            />
          </div>
          <div className="video__field">
            <label htmlFor="video-brand">MARCA (OPCIONAL)</label>
            <input id="video-brand" type="text" value={brief.brand} onChange={(event) => set("brand", event.target.value)} placeholder="Como aparece en la biblioteca" spellCheck={false} />
          </div>
        </div>

        <div className="video__field">
          <label htmlFor="video-texts">TEXTOS EN PANTALLA (OPCIONAL, UNO POR LÍNEA)</label>
          <textarea
            id="video-texts"
            rows={3}
            value={brief.texts}
            onChange={(event) => set("texts", event.target.value)}
            placeholder="Escríbelos tal como deben verse: ortografía y acentos exactos."
          />
        </div>

        <div className="video__field">
          <label htmlFor="video-voice">LOCUCIÓN (OPCIONAL)</label>
          <textarea
            id="video-voice"
            rows={2}
            value={brief.voice}
            onChange={(event) => set("voice", event.target.value)}
            placeholder="Lo que dice la voz, palabra por palabra. Vacío: el video no lleva voz."
          />
        </div>

        <div className="video__field">
          <label htmlFor="video-music">MÚSICA DE FONDO (OPCIONAL)</label>
          <input
            id="video-music"
            type="text"
            value={brief.music}
            onChange={(event) => set("music", event.target.value)}
            placeholder="Cómo suena: p. ej. pop alegre con guitarra, ritmo medio. Vacío: sin música."
          />
        </div>

        <p className="approval__covers">
          Primero verás el guion toma por toma para aprobarlo o pedir cambios; luego AGENTIX te pedirá aprobar el video. {brief.kind === "animated"
            ? "Un video animado se genera en un minuto o dos."
            : "Un video con IA tarda varios minutos y cada uno se aprueba por separado."}
        </p>
        {shown && problem && <p className="video__problem" role="alert">{problem}</p>}
        {busy && <p className="video__problem" role="status">AGENTIX está respondiendo. Envía el video cuando termine.</p>}

        <div className="approval__actions">
          <button type="button" className="ghost-button" onClick={onClose}>CANCELAR</button>
          <button type="button" className="connect-button" onClick={submit} disabled={busy}>
            PEDIR VIDEO <span aria-hidden="true">❯</span>
          </button>
        </div>
      </div>
    </div>
  );
}
