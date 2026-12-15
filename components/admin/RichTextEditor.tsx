"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link2,
  Image as ImageIcon,
  Loader2,
  RemoveFormatting,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  // Kad je zadano, editor nudi ubacivanje slika u tekst (gumb + drag & drop).
  // Prima datoteku, vraća javni URL učitane slike.
  onUploadImage?: (file: File) => Promise<string>;
}

// Čišćenje zalijepljenog sadržaja: lijepljenje iz Worda/Pagesa/weba unosi
// inline stilove, <span> omote i <h1> tagove koji na webu rastegnu cijeli
// članak na veličinu glavnog naslova. Zadržavamo samo dozvoljene tagove i
// atribute; sve ostalo se razmata, a tekst ostaje.
const ALLOWED_TAGS: Record<string, string[]> = {
  p: [],
  h2: [],
  h3: [],
  ul: [],
  ol: [],
  li: [],
  blockquote: [],
  br: [],
  strong: [],
  em: [],
  u: [],
  a: ["href"],
  img: ["src", "alt"],
  figure: [],
  figcaption: [],
};
const RENAMED_TAGS: Record<string, string> = {
  h1: "h2",
  h4: "h3",
  h5: "h3",
  h6: "h3",
  b: "strong",
  i: "em",
};

function sanitizeEditorHtml(html: string): string {
  const source = new DOMParser().parseFromString(html, "text/html");
  const output = document.createElement("div");

  const append = (nodes: NodeListOf<ChildNode>, target: HTMLElement) => {
    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.textContent) target.append(node.textContent);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node as HTMLElement;
      const rawTag = el.tagName.toLowerCase();
      if (rawTag === "script" || rawTag === "style") return;
      const tag = RENAMED_TAGS[rawTag] || rawTag;
      // Naslov ili odlomak koji omata druge blokove (čest artefakt
      // copy-pastea, npr. <h1><p>...</p></h1>) ne zadržavamo kao tag.
      const wrapsBlocks = el.querySelector("p, div, h1, h2, h3, h4, h5, h6, ul, ol") !== null;
      if (!(tag in ALLOWED_TAGS) || (/^(p|h2|h3)$/.test(tag) && wrapsBlocks)) {
        append(el.childNodes, target);
        return;
      }
      const clean = document.createElement(tag);
      ALLOWED_TAGS[tag].forEach((attr) => {
        const attrValue = el.getAttribute(attr);
        if (attrValue && (attr !== "src" || /^https?:/.test(attrValue))) {
          clean.setAttribute(attr, attrValue);
        }
      });
      append(el.childNodes, clean);
      target.appendChild(clean);
    });
  };

  append(source.body.childNodes, output);

  // Slike nose opis u <figure><img><figcaption>: figure bez slike se razmata
  // (ostatak obrisane slike), a gola slika dobiva omot s praznim opisom da se
  // opis može upisati klikom ispod slike.
  output.querySelectorAll("figure").forEach((fig) => {
    if (!fig.querySelector("img")) fig.replaceWith(...Array.from(fig.childNodes));
  });
  output.querySelectorAll("img").forEach((img) => {
    if (img.closest("figure")) return;
    const figure = document.createElement("figure");
    img.replaceWith(figure);
    figure.appendChild(img);
    figure.appendChild(document.createElement("figcaption"));
  });
  return output.innerHTML;
}

// Minimalni editor za blog članke (bez vanjskih ovisnosti): contentEditable
// + execCommand. Sprema HTML koji web renderira kroz prose stilove.
export function RichTextEditor({ value, onChange, placeholder, onUploadImage }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Pozicija kursora u trenutku odabira slike — file dialog i async upload
  // izgube selekciju, pa je vraćamo prije ubacivanja.
  const savedRangeRef = useRef<Range | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Početni sadržaj postavljamo samo kad se izvana promijeni (npr. učitan
  // drugi članak) — ne na svaki keystroke, da ne gubimo kursor.
  // Sadržaj iz baze može biti prljav (članci spremljeni prije sanitizacije
  // ili forma otvorena u starijoj verziji admina) — očistimo ga već pri
  // učitavanju i odmah javimo formi, da se prljavi HTML ne može spremiti.
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const clean = value ? sanitizeEditorHtml(value) : "";
    if (el.innerHTML !== clean) el.innerHTML = clean;
    if (clean !== value) onChange(clean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    onChange(editorRef.current?.innerHTML || "");
  };

  const addLink = () => {
    const url = window.prompt("Adresa poveznice (https://...):");
    if (url) exec("createLink", url);
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    if (
      selection &&
      selection.rangeCount > 0 &&
      editorRef.current?.contains(selection.anchorNode)
    ) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    } else {
      savedRangeRef.current = null;
    }
  };

  const insertImageAtSavedRange = (url: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
    // Slika s mjestom za opis ispod (figcaption); opis se upisuje klikom na
    // sivi tekst ispod slike i smije ostati prazan.
    const imageHtml = `<figure><img src="${url}" alt=""><figcaption></figcaption></figure>`;
    const inserted = document.execCommand("insertHTML", false, imageHtml);
    if (!inserted) {
      // Fallback ako insertHTML ne prođe: slika na kraj sadržaja.
      el.innerHTML += imageHtml;
    }
    savedRangeRef.current = null;
    onChange(el.innerHTML);
  };

  const uploadAndInsert = async (file: File) => {
    if (!onUploadImage) return;
    if (!file.type.startsWith("image/")) return;
    try {
      setUploading(true);
      const url = await onUploadImage(file);
      insertImageAtSavedRange(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Učitavanje slike nije uspjelo");
    } finally {
      setUploading(false);
    }
  };

  const pickImage = () => {
    saveSelection();
    fileInputRef.current?.click();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const html = e.clipboardData.getData("text/html");
    if (!html) return; // čisti tekst preglednik lijepi sam, bez oblikovanja
    e.preventDefault();
    document.execCommand("insertHTML", false, sanitizeEditorHtml(html));
    onChange(editorRef.current?.innerHTML || "");
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!onUploadImage) return;
    const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith("image/"));
    if (!file) return;
    e.preventDefault();
    setDragOver(false);
    // Kursor na mjesto ispuštanja, ako ga preglednik zna izračunati.
    const doc = document as Document & {
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
    };
    savedRangeRef.current = doc.caretRangeFromPoint?.(e.clientX, e.clientY) || null;
    uploadAndInsert(file);
  };

  const tools = [
    { icon: Bold, title: "Podebljano", action: () => exec("bold") },
    { icon: Italic, title: "Kurziv", action: () => exec("italic") },
    { icon: Heading2, title: "Podnaslov", action: () => exec("formatBlock", "<h2>") },
    { icon: Heading3, title: "Manji podnaslov", action: () => exec("formatBlock", "<h3>") },
    { icon: List, title: "Popis", action: () => exec("insertUnorderedList") },
    { icon: ListOrdered, title: "Numerirani popis", action: () => exec("insertOrderedList") },
    { icon: Link2, title: "Poveznica", action: addLink },
    ...(onUploadImage
      ? [{ icon: ImageIcon, title: "Slika", action: pickImage, busy: true }]
      : []),
    { icon: RemoveFormatting, title: "Očisti oblikovanje", action: () => exec("removeFormat") },
  ];

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="flex flex-wrap gap-1 p-2 bg-gray-50 border-b border-gray-200">
        {tools.map((tool) => (
          <button
            key={tool.title}
            type="button"
            title={tool.title}
            disabled={uploading && "busy" in tool}
            onMouseDown={(e) => {
              e.preventDefault();
              tool.action();
            }}
            className="p-2 rounded hover:bg-gray-200 text-gray-600 transition-colors disabled:opacity-50"
          >
            {uploading && "busy" in tool ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <tool.icon className="h-4 w-4" />
            )}
          </button>
        ))}
      </div>
      {onUploadImage && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadAndInsert(file);
            e.target.value = "";
          }}
        />
      )}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={() => onChange(editorRef.current?.innerHTML || "")}
        onPaste={handlePaste}
        onDragOver={(e) => {
          if (onUploadImage && e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        data-placeholder={placeholder}
        className={`min-h-[320px] p-4 focus:outline-none prose prose-sm max-w-none [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-blue-600 [&_a]:underline [&_img]:max-w-full [&_img]:my-3 [&_figure]:my-4 [&_figure_img]:my-0 [&_figcaption]:mt-2 [&_figcaption]:text-sm [&_figcaption]:italic [&_figcaption]:text-gray-500 [&_figcaption:empty]:before:content-['Kliknite_i_upišite_opis_slike'] [&_figcaption:empty]:before:text-gray-300 [&_figcaption:empty]:before:not-italic ${
          dragOver ? "bg-secondary/5 outline outline-2 outline-dashed outline-secondary/40" : ""
        }`}
      />
    </div>
  );
}
