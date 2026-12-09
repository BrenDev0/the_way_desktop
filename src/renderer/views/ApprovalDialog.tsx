import { useEffect, useRef, useState } from "react";
import type { ApprovalPrompt } from "../../core/bridge";
import { previewPicture } from "../../core/files/previewPicture";
import { PreviewPicture } from "./files/PreviewPicture";

interface Props {
  prompt: ApprovalPrompt;
  onAnswer(approved: boolean, feedback: string, args?: Record<string, string>): void;
}

const WHAT: Record<string, string> = {
  RequestComputerAccess: "Dar acceso de solo lectura a una carpeta de este equipo",
  UpdateFile: "Modificar un archivo de este equipo",
  MovePath: "Mover o renombrar en este equipo",
  RenamePath: "Renombrar en este equipo",
  DeleteFile: "Eliminar un archivo de este equipo",
  DeleteDir: "Eliminar una carpeta de este equipo",
  UploadToProject: "Subir archivos a un proyecto",
  DownloadFromProject: "Descargar archivos a este equipo",
  ClickBrowserElement: "Hacer clic en el navegador",
  TypeInBrowser: "Escribir en el navegador",
  SendWhatsappMessage: "Enviar un mensaje de WhatsApp",
  EditProjectFile: "Modificar un archivo del proyecto",
  MoveProjectPath: "Mover en un proyecto",
  RenameProjectPath: "Renombrar en un proyecto",
  DeleteProjectPath: "Eliminar de un proyecto",
  RememberPreference: "Guardar una preferencia permanente",
  BuildSkill: "Crear o actualizar una habilidad de la organización",
  GenerateImages: "Generar imágenes",
  EditImage: "Editar una imagen",
  GenerateVideo: "Generar un video",
  AnimateImage: "Animar una imagen en video",
  EditVideo: "Editar un video",
  LipSyncVideo: "Sincronizar los labios con la voz",
  RenderCodeVideo: "Generar un video con código",
  CreateStoryboard: "Aprobar el guion del video",
  AddMusicToVideo: "Poner música de fondo",
};

/** How each pickable value reads; anything unknown shows as itself. An image edit runs the
 *  same two models through OpenAI's edit endpoint, so it names them as edits. */
const OPTION: Record<string, { label: string; hint: string }> = {
  "gpt-image-2.5-flare": { label: "Flare", hint: "Rápido — buena calidad para el día a día" },
  "gpt-image-2.5-sunburst": { label: "Sunburst", hint: "Máximo detalle y estilo — más lento" },
  "kling-4": { label: "Kling 4.0", hint: "La mejor calidad por su precio" },
  "kling-3": { label: "Kling 3.0", hint: "El más económico — cualquier toma sin un avatar que hable" },
  "seedance-2.5": { label: "Seedance 2.5", hint: "Realismo y varias escenas — hasta 30 s" },
  "seedance-2.0": { label: "Seedance 2.0", hint: "Realismo y varias escenas" },
  "kling-omni": { label: "Kling Omni", hint: "Cambia el video y conserva su movimiento" },
  "veed-lipsync-2": { label: "VEED Lipsync 2", hint: "Buen equilibrio — US$0,07 por segundo" },
  "sync-3": { label: "Sync 3", hint: "La mejor calidad — US$8 por minuto" },
  "kling-lipsync": { label: "Kling LipSync", hint: "El más económico — solo clips de 2 a 10 s" },
};
const EDIT_OPTION: Record<string, { label: string; hint: string }> = {
  "gpt-image-2.5-flare": { label: "Flare Edit", hint: "Rápido — ideal para ajustes en varias rondas" },
  "gpt-image-2.5-sunburst": { label: "Sunburst Edit", hint: "Conserva mejor los detalles en cada edición — más lento" },
};
const IMAGE_TOOLS = new Set(["GenerateImages", "EditImage"]);
const IMAGES_PER_APPROVAL = 10;
const VIDEO_TOOLS = new Set(["GenerateVideo", "AnimateImage", "EditVideo", "LipSyncVideo", "RenderCodeVideo"]);

const CHOICE_LABEL: Record<string, string> = { model: "MODELO" };

const loadPicture = (project: string, path: string) => window.desktop.viewer.project(project, path);

/** One question at a time: the agent is paused until it is answered. */
export function ApprovalDialog({ prompt, onAnswer }: Props) {
  const { call, preview, origin } = prompt;
  const choices = Object.entries(call.choices ?? {}).filter(([, values]) => values.length > 1);
  const initial = () =>
    Object.fromEntries(
      choices.map(([name, values]) => {
        const asked = call.args[name];
        return [name, typeof asked === "string" && values.includes(asked) ? asked : values[0]];
      }),
    );

  const [feedback, setFeedback] = useState("");
  const [picked, setPicked] = useState<Record<string, string>>(initial);
  const allow = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setFeedback("");
    setPicked(initial());
    allow.current?.focus();
    // a new prompt starts from what its own call asked for
  }, [prompt.id]);

  const changes = feedback.trim();
  const shown = previewPicture(preview);
  const where = call.location === "desktop" ? "EN ESTE EQUIPO" : "EN EL SERVIDOR";
  const options = call.name === "EditImage" ? EDIT_OPTION : OPTION;

  return (
    <div className="approval" role="dialog" aria-modal="true" aria-labelledby="approval-title">
      <div className="approval__panel connection-card">
        <div className="card-heading"><span>APROBACIÓN REQUERIDA</span><span className="card-heading__accent">● {where}</span></div>
        {origin && <p className="approval__origin">TAREA EN SEGUNDO PLANO · <span className="selectable">{origin}</span></p>}
        <h2 id="approval-title">{WHAT[call.name] ?? call.name}</h2>
        <p className="approval__tool">{call.name}</p>
        {call.detail && <p className="approval__detail selectable">{call.detail}</p>}
        {shown.picture && (
          <PreviewPicture className="approval__picture" project={shown.picture.project} path={shown.picture.path} load={loadPicture} />
        )}
        {preview
          ? <pre className="approval__preview selectable">{shown.text}</pre>
          : <pre className="approval__preview selectable">{JSON.stringify(call.args, null, 2)}</pre>}

        {choices.map(([name, values]) => (
          <fieldset key={name} className="approval__choice">
            <legend>{CHOICE_LABEL[name] ?? name.toUpperCase()}</legend>
            <div className="approval__options" role="radiogroup">
              {values.map((value) => (
                <label key={value} className={picked[name] === value ? "approval__option approval__option--on" : "approval__option"}>
                  <input
                    type="radio"
                    name={`choice-${name}`}
                    value={value}
                    checked={picked[name] === value}
                    onChange={() => setPicked((current) => ({ ...current, [name]: value }))}
                  />
                  <span className="approval__option-label">{options[value]?.label ?? value}</span>
                  {options[value] && <span className="approval__option-hint">{options[value].hint}</span>}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        {IMAGE_TOOLS.has(call.name) && (
          <p className="approval__covers">
            Esta aprobación cubre hasta {IMAGES_PER_APPROVAL} imágenes, generadas y editadas, en {origin ? "esta tarea" : "esta respuesta"}
            {" "}con el modelo que elijas: AGENTIX puede refinar el resultado en varias rondas sin volver a preguntarte.
          </p>
        )}
        {VIDEO_TOOLS.has(call.name) && (
          <p className="approval__covers">
            Esta aprobación cubre solo este video: tarda unos minutos y cada video se aprueba por separado.
          </p>
        )}
        {call.name === "CreateStoryboard" && (
          <p className="approval__covers">
            Este es el guion toma por toma. No se genera ningún video hasta que lo apruebes; si algo no te convence
            (un texto, la marca, la música, una toma), escríbelo abajo y te mostrará el guion corregido.
          </p>
        )}
        <label htmlFor="approval-feedback">¿QUIERES CAMBIOS? ESCRÍBELOS Y SE REHARÁ ANTES DE EJECUTARSE (OPCIONAL)</label>
        <div className="url-field">
          <span aria-hidden="true">❯</span>
          <input
            id="approval-feedback"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && changes) onAnswer(false, changes); }}
            spellCheck={false}
          />
        </div>
        {changes && (
          <p className="approval__covers">
            No se ejecutará así: el asistente aplicará tus cambios y te lo volverá a mostrar para que lo apruebes.
          </p>
        )}
        <div className="approval__actions">
          {/* Text in the box is never dropped: it always goes back as changes to make before anything runs. */}
          <button type="button" className="ghost-button" onClick={() => onAnswer(false, changes)}>RECHAZAR</button>
          {changes ? (
            <button type="button" className="connect-button" onClick={() => onAnswer(false, changes)}>
              PEDIR CAMBIOS <span aria-hidden="true">↻</span>
            </button>
          ) : (
            <button type="button" ref={allow} className="connect-button" onClick={() => onAnswer(true, "", choices.length ? picked : undefined)}>
              PERMITIR <span aria-hidden="true">✓</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
