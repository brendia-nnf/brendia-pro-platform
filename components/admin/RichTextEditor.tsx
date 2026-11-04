"use client";

import { useEffect, useRef } from "react";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link2,
  RemoveFormatting,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

// Minimalni editor za blog članke (bez vanjskih ovisnosti): contentEditable
// + execCommand. Sprema HTML koji web renderira kroz prose stilove.
export function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  // Početni sadržaj postavljamo samo kad se izvana promijeni (npr. učitan
  // drugi članak) — ne na svaki keystroke, da ne gubimo kursor.
  useEffect(() => {
    const el = editorRef.current;
    if (el && el.innerHTML !== value) {
      el.innerHTML = value || "";
    }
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

  const tools = [
    { icon: Bold, title: "Podebljano", action: () => exec("bold") },
    { icon: Italic, title: "Kurziv", action: () => exec("italic") },
    { icon: Heading2, title: "Podnaslov", action: () => exec("formatBlock", "<h2>") },
    { icon: Heading3, title: "Manji podnaslov", action: () => exec("formatBlock", "<h3>") },
    { icon: List, title: "Popis", action: () => exec("insertUnorderedList") },
    { icon: ListOrdered, title: "Numerirani popis", action: () => exec("insertOrderedList") },
    { icon: Link2, title: "Poveznica", action: addLink },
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
            onMouseDown={(e) => {
              e.preventDefault();
              tool.action();
            }}
            className="p-2 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          >
            <tool.icon className="h-4 w-4" />
          </button>
        ))}
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={() => onChange(editorRef.current?.innerHTML || "")}
        data-placeholder={placeholder}
        className="min-h-[320px] p-4 focus:outline-none prose prose-sm max-w-none [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-blue-600 [&_a]:underline"
      />
    </div>
  );
}
