import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import type { AuthState } from "../core/auth";
import type { ComputerActivity, ComputerGrant } from "../core/computer/access";
import type { Attachment, ChatFolder, ChatMessage, Conversation } from "../core/api";
import {
  CHANNELS,
  type ActivityEvent,
  type Appearance,
  type ApprovalPrompt,
  type DesktopBridge,
  type TextEvent,
  type ToolCheck,
  type Unsubscribe,
  type ViewedFile,
  type ViewTarget,
  type WorkingPlace,
} from "../core/bridge";
import type { ConnectionResult, ServerConnectionPort, ServerSettings } from "../core/connection";
import type { ApprovalDecision } from "../core/tools/runner";
import type { UpdateCheck } from "../core/update";

const connection: ServerConnectionPort = {
  load: () => ipcRenderer.invoke("connection:load") as Promise<ServerSettings>,
  connect: (baseUrl: string) => ipcRenderer.invoke("connection:connect", baseUrl) as Promise<ConnectionResult>,
  check: (baseUrl: string) => ipcRenderer.invoke("connection:check", baseUrl) as Promise<ConnectionResult>,
};

/** Subscribes to one event channel; the window never gets ipcRenderer itself. */
function listen<T>(channel: string, listener: (payload: T) => void): Unsubscribe {
  const handler = (_event: IpcRendererEvent, payload: T) => listener(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

let speeches = 0;

const desktop: DesktopBridge = {
  connection,
  appearance: {
    get: () => ipcRenderer.invoke(CHANNELS.appearanceGet) as Promise<Appearance>,
    set: (theme) => ipcRenderer.invoke(CHANNELS.appearanceSet, theme) as Promise<Appearance>,
    onChange: (listener) => listen<Appearance>(CHANNELS.appearanceChanged, listener),
  },
  auth: {
    state: () => ipcRenderer.invoke(CHANNELS.authState) as Promise<AuthState>,
    login: (email, password) => ipcRenderer.invoke(CHANNELS.authLogin, email, password) as Promise<AuthState>,
    logout: () => ipcRenderer.invoke(CHANNELS.authLogout) as Promise<AuthState>,
    onSignedOut: (listener) => listen(CHANNELS.authSignedOut, () => listener()),
  },
  computer: {
    grants: () => ipcRenderer.invoke(CHANNELS.computerGrants) as Promise<ComputerGrant[]>,
    add: () => ipcRenderer.invoke(CHANNELS.computerGrantAdd) as Promise<ComputerGrant[]>,
    addHome: () => ipcRenderer.invoke(CHANNELS.computerGrantAddHome) as Promise<ComputerGrant[]>,
    remove: (id) => ipcRenderer.invoke(CHANNELS.computerGrantRemove, id) as Promise<ComputerGrant[]>,
    log: () => ipcRenderer.invoke(CHANNELS.computerLog) as Promise<ComputerActivity[]>,
    clearLog: () => ipcRenderer.invoke(CHANNELS.computerLogClear) as Promise<ComputerActivity[]>,
  },
  workspace: {
    current: () => ipcRenderer.invoke(CHANNELS.workspaceCurrent) as Promise<string | null>,
    choose: () => ipcRenderer.invoke(CHANNELS.workspaceChoose) as Promise<string | null>,
    place: () => ipcRenderer.invoke(CHANNELS.workspacePlace) as Promise<WorkingPlace>,
    setRemote: (project, path) => ipcRenderer.invoke(CHANNELS.workspaceSetRemote, project, path) as Promise<WorkingPlace>,
    use: (mode) => ipcRenderer.invoke(CHANNELS.workspaceUse, mode) as Promise<WorkingPlace>,
  },
  conversations: {
    list: () => ipcRenderer.invoke(CHANNELS.conversationsList) as Promise<Conversation[]>,
    create: (title) => ipcRenderer.invoke(CHANNELS.conversationsCreate, title) as Promise<Conversation>,
    messages: (id) => ipcRenderer.invoke(CHANNELS.conversationsMessages, id) as Promise<ChatMessage[]>,
    send: (id, message, voice, attachments) =>
      ipcRenderer.invoke(CHANNELS.conversationsSend, id, message, voice === true, attachments ?? []) as Promise<Conversation>,
    attach: (name, contentType, data) => ipcRenderer.invoke(CHANNELS.conversationsAttach, name, contentType, data) as Promise<Attachment>,
    resume: (id) => ipcRenderer.invoke(CHANNELS.conversationsResume, id) as Promise<Conversation>,
    retry: (id) => ipcRenderer.invoke(CHANNELS.conversationsRetry, id) as Promise<Conversation>,
    stop: (id) => ipcRenderer.invoke(CHANNELS.conversationsStop, id) as Promise<Conversation>,
    remove: (id) => ipcRenderer.invoke(CHANNELS.conversationsRemove, id) as Promise<void>,
    folders: {
      list: () => ipcRenderer.invoke(CHANNELS.conversationsFolders) as Promise<ChatFolder[]>,
      create: (name) => ipcRenderer.invoke(CHANNELS.conversationsCreateFolder, name) as Promise<ChatFolder>,
      rename: (id, name) => ipcRenderer.invoke(CHANNELS.conversationsRenameFolder, id, name) as Promise<ChatFolder>,
      remove: (id) => ipcRenderer.invoke(CHANNELS.conversationsRemoveFolder, id) as Promise<void>,
    },
    move: (id, folderId) => ipcRenderer.invoke(CHANNELS.conversationsMove, id, folderId) as Promise<Conversation>,
    onUpdate: (listener) => listen<Conversation>(CHANNELS.conversationsUpdate, listener),
    onText: (listener) => listen<TextEvent>(CHANNELS.conversationsText, listener),
    onActivity: (listener) => listen<ActivityEvent>(CHANNELS.conversationsActivity, listener),
  },
  approvals: {
    onRequest: (listener) => listen<ApprovalPrompt>(CHANNELS.approvalsRequest, listener),
    respond: (id: string, decision: ApprovalDecision) =>
      ipcRenderer.invoke(CHANNELS.approvalsRespond, id, decision) as Promise<void>,
    onSettled: (listener) => listen<string[]>(CHANNELS.approvalsSettled, listener),
    auto: () => ipcRenderer.invoke(CHANNELS.approvalsAuto) as Promise<boolean>,
    setAuto: (on) => ipcRenderer.invoke(CHANNELS.approvalsSetAuto, on === true) as Promise<boolean>,
    onAutoChanged: (listener) => listen<boolean>(CHANNELS.approvalsAutoChanged, listener),
  },
  tools: {
    check: () => ipcRenderer.invoke(CHANNELS.toolsCheck) as Promise<ToolCheck>,
  },
  links: {
    open: (url) => ipcRenderer.invoke(CHANNELS.linksOpen, url) as Promise<void>,
  },
  found: {
    open: (path) => ipcRenderer.invoke(CHANNELS.foundOpen, path) as Promise<void>,
    reveal: (path) => ipcRenderer.invoke(CHANNELS.foundReveal, path) as Promise<void>,
  },
  app: {
    update: () => ipcRenderer.invoke(CHANNELS.appUpdate) as Promise<UpdateCheck>,
    installUpdate: () => ipcRenderer.invoke(CHANNELS.appInstallUpdate) as Promise<void>,
  },
  viewer: {
    project: (projectName, path) => ipcRenderer.invoke(CHANNELS.viewerProject, projectName, path) as Promise<ViewedFile>,
    local: (path) => ipcRenderer.invoke(CHANNELS.viewerLocal, path) as Promise<ViewedFile>,
    save: (name, data) => ipcRenderer.invoke(CHANNELS.viewerSave, name, data) as Promise<string | null>,
    openExternal: (name, data) => ipcRenderer.invoke(CHANNELS.viewerOpenExternal, name, data) as Promise<void>,
    onShow: (listener) => listen<ViewTarget>(CHANNELS.viewerShow, listener),
  },
  voice: {
    transcribe: (wav) => ipcRenderer.invoke(CHANNELS.voiceTranscribe, wav) as Promise<string>,
    // The audio comes back as events tagged with this call's id, piece by piece, while the
    // call itself resolves once the last piece is in.
    speak: async (text, chunk) => {
      const stream = `${Date.now()}-${++speeches}`;
      const off = listen<{ stream: string; pcm: Uint8Array }>(CHANNELS.voiceChunk, (piece) => {
        if (piece.stream === stream) chunk(piece.pcm);
      });
      try {
        await ipcRenderer.invoke(CHANNELS.voiceSpeak, text, stream);
      } finally {
        off();
      }
    },
    warm: () => ipcRenderer.invoke(CHANNELS.voiceWarm) as Promise<void>,
    microphoneAccess: () => ipcRenderer.invoke(CHANNELS.voiceMicAccess) as Promise<"granted" | "denied">,
  },
  dock: {
    tasks: () => ipcRenderer.invoke(CHANNELS.dockTasks),
    onTasks: (listener) => listen(CHANNELS.dockTasksChanged, listener),
    dismiss: (taskId) => ipcRenderer.invoke(CHANNELS.dockDismiss, taskId) as Promise<void>,
    interactive: (on) => ipcRenderer.send(CHANNELS.dockInteractive, on === true),
    openProject: (name, path) => ipcRenderer.send(CHANNELS.dockOpenProject, { name, path }),
    openConversation: (conversationId) => ipcRenderer.send(CHANNELS.dockOpenConversation, conversationId),
    review: () => ipcRenderer.send(CHANNELS.dockReview),
    show: (target) => ipcRenderer.send(CHANNELS.viewerShow, target),
    approve: (taskId, decisions) => ipcRenderer.invoke(CHANNELS.dockApprove, taskId, decisions) as Promise<void>,
    stop: (taskId) => ipcRenderer.invoke(CHANNELS.dockStop, taskId) as Promise<void>,
    resume: (taskId) => ipcRenderer.invoke(CHANNELS.dockResume, taskId) as Promise<void>,
    thumbnail: (project, path) =>
      ipcRenderer.invoke(CHANNELS.dockThumbnail, project, path) as Promise<{ data: Uint8Array; contentType: string } | null>,
    onOpenProject: (listener) => listen(CHANNELS.dockOpenProject, listener),
    onOpenConversation: (listener) => listen(CHANNELS.dockOpenConversation, listener),
  },
  tasks: {
    list: () => ipcRenderer.invoke(CHANNELS.tasksList),
    onChanged: (listener) => listen(CHANNELS.tasksChanged, listener),
  },
  files: {
    list: (folder) => ipcRenderer.invoke(CHANNELS.filesList, folder),
    createFolder: (parent, name) => ipcRenderer.invoke(CHANNELS.filesCreateFolder, parent, name),
    rename: (path, name) => ipcRenderer.invoke(CHANNELS.filesRename, path, name),
    move: (path, folder) => ipcRenderer.invoke(CHANNELS.filesMove, path, folder),
    remove: (path) => ipcRenderer.invoke(CHANNELS.filesRemove, path),
    reveal: (path) => ipcRenderer.invoke(CHANNELS.filesReveal, path),
  },
  projects: {
    list: () => ipcRenderer.invoke(CHANNELS.projectsList),
    create: (name) => ipcRenderer.invoke(CHANNELS.projectsCreate, name),
    tree: (projectId) => ipcRenderer.invoke(CHANNELS.projectsTree, projectId),
    upload: (localPath, project, destination) => ipcRenderer.invoke(CHANNELS.projectsUpload, localPath, project, destination),
    download: (project, path, localFolder) => ipcRenderer.invoke(CHANNELS.projectsDownload, project, path, localFolder),
    removeEntry: (projectId, kind, id) => ipcRenderer.invoke(CHANNELS.projectsRemoveEntry, projectId, kind, id),
    removeProject: (projectId) => ipcRenderer.invoke(CHANNELS.projectsRemoveProject, projectId),
  },
};

contextBridge.exposeInMainWorld("desktop", desktop);
