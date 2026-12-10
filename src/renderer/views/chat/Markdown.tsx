import { createContext, memo, useContext, useMemo, useState, type ReactNode } from "react";
import ReactMarkdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ProducedFile } from "../../../core/files/produced";
import type { OpenTarget } from "./ToolCard";

/**
 * An assistant reply as formatted text: headings, lists, tables, code, quotes, links.
 *
 * Markdown only -- raw HTML in a reply is shown as text, never run. Links open in the
 * system browser (the window itself never navigates), and an image is offered as a link
 * rather than fetched: a reply must not make the app load whatever address it names.
 */
export const Markdown = memo(function Markdown({
  text,
  files,
  onOpenFile,
}: {
  text: string;
  /** Files the conversation's tools made: a reply that names one gets a link that opens it. */
  files?: ProducedFile[];
  onOpenFile?(target: OpenTarget): void;
}) {
  const shown = useMemo(() => (files?.length ? linkNames(text, files) : text), [text, files]);
  return (
    <OpenFile.Provider value={onOpenFile ?? null}>
      <div className="markdown selectable">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS} urlTransform={urlTransform}>
          {shown}
        </ReactMarkdown>
      </div>
    </OpenFile.Provider>
  );
});

const OpenFile = createContext<((target: OpenTarget) => void) | null>(null);

const PROJECT_FILE = /^projectfile:/i;

const urlTransform = (url: string) => (/^(computer|projectfile):/i.test(url) ? url : defaultUrlTransform(url));

/** Turns each name of a produced file that the reply writes (plain or in code) into a link that opens it. */
export function linkNames(text: string, files: ProducedFile[]): string {
  const byName = new Map<string, ProducedFile>();
  for (const file of files) {
    if (file.kind !== "file") continue;
    const name = file.path.split("/").pop()!.toLowerCase();
    if (name.includes(".") && !byName.has(name)) byName.set(name, file);
  }
  if (!byName.size) return text;
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, (c) => "\\" + c));
  const pattern = new RegExp(`(\`?)(?<![\\w/.\\-\\[(])(${names.join("|")})(?![\\w\\-\\]])\\1`, "gi");
  // code fences are left as they are
  return text
    .split(/(```[\s\S]*?```)/)
    .map((part, index) =>
      index % 2 ? part : part.replace(pattern, (whole, _tick: string, name: string) => {
        const file = byName.get(name.toLowerCase())!;
        return `[${name}](projectfile:${encodeURIComponent(`${file.project}/${file.path}`)})`;
      }),
    )
    .join("");
}

const COMPONENTS: Components = {
  a: ({ href, children }) => <Link href={href}>{children}</Link>,
  img: ({ src, alt }) => (
    <Link href={typeof src === "string" ? src : undefined}>{`🖼 ${alt || "Imagen"}`}</Link>
  ),
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  table: ({ children }) => (
    // a wide table scrolls on its own instead of pushing the bubble past the chat
    <div className="markdown__table">
      <table>{children}</table>
    </div>
  ),
  input: ({ checked }) => <input type="checkbox" checked={Boolean(checked)} readOnly disabled />,
};

const FOUND = /^computer:/i;

function pathOf(href: string): string {
  const raw = href.replace(FOUND, "").replace(/^\/+/, "");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** A file the agent found: its name opens it, the small folder button shows where it is. */
function FoundLink({ path, children }: { path: string; children: ReactNode }) {
  const [failed, setFailed] = useState<string | null>(null);
  const run = (action: "open" | "reveal") => {
    setFailed(null);
    window.desktop.found[action](path).catch((error: unknown) => {
      setFailed(error instanceof Error ? error.message : "No se pudo abrir.");
    });
  };
  return (
    <span className="markdown__found">
      <a
        href="#"
        className="markdown__link"
        title={path}
        onClick={(event) => {
          event.preventDefault();
          run("open");
        }}
      >
        {children}
      </a>{" "}
      <a
        href="#"
        className="markdown__link markdown__found-folder"
        title="Mostrar en su carpeta"
        onClick={(event) => {
          event.preventDefault();
          run("reveal");
        }}
      >
        📂 carpeta
      </a>
      {failed && <span className="markdown__found-error"> ({failed})</span>}
    </span>
  );
}

function ProjectLink({ target, children }: { target: string; children: ReactNode }) {
  const open = useContext(OpenFile);
  let path = target;
  try {
    path = decodeURIComponent(target);
  } catch {
    // keep the raw text
  }
  const slash = path.indexOf("/");
  if (!open || slash < 1) return <span className="markdown__link markdown__link--inert">{children}</span>;
  return (
    <a
      href="#"
      className="markdown__link"
      title={path.startsWith(".the_way/") ? path.split("/").pop() : path}
      onClick={(event) => {
        event.preventDefault();
        open({ project: path.slice(0, slash), path: path.slice(slash + 1), kind: "file" });
      }}
    >
      {children}
    </a>
  );
}

function Link({ href, children }: { href?: string; children: ReactNode }) {
  if (href && PROJECT_FILE.test(href)) return <ProjectLink target={href.replace(PROJECT_FILE, "")}>{children}</ProjectLink>;
  if (href && FOUND.test(href)) return <FoundLink path={pathOf(href)}>{children}</FoundLink>;
  const safe = href && /^(https?:|mailto:)/i.test(href) ? href : undefined;
  if (!safe) return <span className="markdown__link markdown__link--inert">{children}</span>;
  return (
    <a
      href={safe}
      className="markdown__link"
      title={safe}
      onClick={(event) => {
        event.preventDefault();
        void window.desktop.links.open(safe);
      }}
    >
      {children}
    </a>
  );
}

function CodeBlock({ children }: { children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="markdown__code">
      <button
        type="button"
        className="markdown__copy"
        onClick={(event) => {
          const code = event.currentTarget.parentElement?.querySelector("pre")?.textContent ?? "";
          void navigator.clipboard.writeText(code).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
      >
        {copied ? "COPIADO ✓" : "COPIAR"}
      </button>
      <pre>{children}</pre>
    </div>
  );
}
