/** How tool calls read to the operator: shared by the chat's cards and the tasks column. */

/** Where a tool acts, so "created a folder" says whether it was on this computer or the server. */
export type Place = "equipo" | "proyecto" | "web" | "navegador" | "agente";

const TOOLS: Record<string, [label: string, place: Place]> = {
  ReadFile: ["Leer archivo", "equipo"],
  ListDir: ["Listar carpeta", "equipo"],
  SearchFile: ["Buscar archivos", "equipo"],
  SearchCode: ["Buscar en archivos", "equipo"],
  CreateDir: ["Crear carpeta", "equipo"],
  CreateFile: ["Crear archivo", "equipo"],
  UpdateFile: ["Modificar archivo", "equipo"],
  CopyPath: ["Copiar", "equipo"],
  MovePath: ["Mover o renombrar", "equipo"],
  RenamePath: ["Renombrar", "equipo"],
  DeleteFile: ["Eliminar archivo", "equipo"],
  DeleteDir: ["Eliminar carpeta", "equipo"],
  UploadToProject: ["Subir al proyecto", "proyecto"],
  DownloadFromProject: ["Descargar del proyecto", "equipo"],
  ListProjects: ["Ver proyectos", "proyecto"],
  CreateProject: ["Crear proyecto", "proyecto"],
  ListProjectFolder: ["Listar carpeta del proyecto", "proyecto"],
  FindProjectFiles: ["Buscar en el proyecto", "proyecto"],
  ReadProjectFile: ["Leer archivo del proyecto", "proyecto"],
  WriteProjectFile: ["Escribir archivo del proyecto", "proyecto"],
  EditProjectFile: ["Modificar archivo del proyecto", "proyecto"],
  CreateProjectFolder: ["Crear carpeta en el proyecto", "proyecto"],
  CopyProjectPath: ["Copiar en el proyecto", "proyecto"],
  MoveProjectPath: ["Mover en el proyecto", "proyecto"],
  RenameProjectPath: ["Renombrar en el proyecto", "proyecto"],
  DeleteProjectPath: ["Eliminar del proyecto", "proyecto"],
  BuildHtmlPage: ["Crear página HTML", "proyecto"],
  HtmlToPdf: ["Convertir a PDF", "proyecto"],
  ReadPdf: ["Leer PDF", "proyecto"],
  EditPdfPages: ["Editar páginas del PDF", "proyecto"],
  MergePdfs: ["Unir PDFs", "proyecto"],
  PdfToImages: ["PDF a imágenes", "proyecto"],
  ImagesToPdf: ["Imágenes a PDF", "proyecto"],
  InspectImage: ["Ver detalles de imagen", "proyecto"],
  TransformImage: ["Ajustar imagen", "proyecto"],
  AddTextToImage: ["Poner texto en imagen", "proyecto"],
  RequestComputerAccess: ["Pedir acceso a una carpeta", "equipo"],
  ListComputerFolder: ["Listar carpeta con acceso", "equipo"],
  SearchComputer: ["Buscar en el equipo", "equipo"],
  SearchComputerText: ["Buscar texto en el equipo", "equipo"],
  ReadComputerFile: ["Leer archivo del equipo", "equipo"],
  OverlayImage: ["Superponer imagen", "proyecto"],
  GenerateImages: ["Generar imágenes", "proyecto"],
  EditImage: ["Editar imagen", "proyecto"],
  GenerateVideo: ["Generar video", "proyecto"],
  AnimateImage: ["Animar imagen en video", "proyecto"],
  EditVideo: ["Editar video", "proyecto"],
  AddTextToVideo: ["Poner texto en video", "proyecto"],
  AddLogoToVideo: ["Poner logo en video", "proyecto"],
  ComposeVideo: ["Unir imágenes y clips en un video", "proyecto"],
  RenderCodeVideo: ["Generar video con código", "proyecto"],
  ReadVideoTheme: ["Leer guía del tema de video", "proyecto"],
  OpenVideoForm: ["Abrir el formulario de video", "agente"],
  DrawStoryboard: ["Dibujar el guion", "proyecto"],
  CreateStoryboard: ["Guion del video", "proyecto"],
  AddMusicToVideo: ["Poner música en video", "proyecto"],
  HtmlToPng: ["Convertir a imagen PNG", "proyecto"],
  StartBackgroundTask: ["Iniciar tarea en segundo plano", "agente"],
  CheckBackgroundTask: ["Revisar tarea en segundo plano", "agente"],
  DeliverTask: ["Entregar tarea", "proyecto"],
  WebSearch: ["Buscar en la web", "web"],
  ExtractWebPages: ["Leer páginas web", "web"],
  MapWebPages: ["Explorar sitio web", "web"],
  CrawlWebPages: ["Recorrer sitio web", "web"],
  WebResearch: ["Investigar en la web", "web"],
  OpenBrowserPage: ["Abrir página", "navegador"],
  ReadBrowserPage: ["Leer página", "navegador"],
  ClickBrowserElement: ["Hacer clic", "navegador"],
  TypeInBrowser: ["Escribir en el navegador", "navegador"],
  ListBrowserTabs: ["Ver pestañas", "navegador"],
  SwitchBrowserTab: ["Cambiar de pestaña", "navegador"],
  CloseBrowser: ["Cerrar navegador", "navegador"],
  FindWhatsappChat: ["Buscar chat de WhatsApp", "navegador"],
  ReadWhatsappChat: ["Leer chat de WhatsApp", "navegador"],
  SendWhatsappMessage: ["Enviar mensaje de WhatsApp", "navegador"],
  ReadSkill: ["Consultar skill", "agente"],
  SaveSkill: ["Guardar skill", "agente"],
  BuildSkill: ["Crear skill", "agente"],
  ReadKnowledgeDocument: ["Consultar conocimiento", "agente"],
  RememberPreference: ["Recordar preferencia", "agente"],
};

export const PLACES: Record<Place, string> = {
  equipo: "ESTE EQUIPO",
  proyecto: "PROYECTO EN EL SERVIDOR",
  web: "WEB",
  navegador: "NAVEGADOR",
  agente: "AGENTIX",
};

// The argument that says what a call was about, in the order worth showing.
// Local tool names come from src/core/tools/*.ts; project and web ones from the server's tool schemas.
const KEYS = ["name", "project", "path", "file_path", "dir_path", "file_name", "folder_path", "local_path", "destination_path", "destination", "output_path", "source", "to", "target", "url", "query", "pattern", "match", "chat", "description", "task_id"];

export function detail(args: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const key of KEYS) {
    const value = args[key];
    if (typeof value === "string" && value.trim() && !parts.includes(value)) parts.push(value.trim());
    if (parts.length === 2) break;
  }
  return parts.join(" · ");
}

/** Spanish label and where it acts; an unknown tool (newer server) keeps its own name. */
export function toolInfo(name: string): [label: string, place: Place] {
  return TOOLS[name] ?? [name, "agente"];
}
