"use client";

import { useState } from "react";
import { Check, Copy, Download, Lightbulb } from "lucide-react";
import type { NotesContent } from "@/types";
import { downloadText, notesToText, slugify } from "@/lib/notes";
import { Button } from "@/components/ui/button";

export function NotesView({ notes, actions }: { notes: NotesContent; actions?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(notesToText(notes));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold md:text-3xl">{notes.title}</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={copy}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? "Copied!" : "Copy"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadText(`${slugify(notes.title)}.txt`, notesToText(notes))}
          >
            <Download aria-hidden /> Download .txt
          </Button>
          {actions}
        </div>
        <span role="status" className="sr-only">
          {copied ? "Notes copied to clipboard" : ""}
        </span>
      </header>

      <section className="card-flat fill-butter p-5">
        <h3 className="mb-1 text-sm font-bold tracking-wide uppercase">TL;DR</h3>
        <p className="text-lg font-semibold">{notes.tldr}</p>
      </section>

      {notes.sections.map((s) => (
        <section key={s.heading} className="card-flat p-5">
          <h3 className="text-xl font-bold">{s.heading}</h3>
          <p className="mt-2">{s.summary}</p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {s.keyPoints.map((k) => (
              <li key={k} className="flex gap-2">
                <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-grape" />
                <span>{k}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {notes.definitions.length > 0 && (
        <section className="card-flat fill-lilac p-5">
          <h3 className="mb-3 text-xl font-bold">Key terms</h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            {notes.definitions.map((d) => (
              <div key={d.term} className="rounded-2xl border-2 border-ink bg-paper p-3 text-ink">
                <dt className="font-bold">{d.term}</dt>
                <dd className="text-[15px]">{d.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {notes.examples.length > 0 && (
        <section className="card-flat fill-matcha p-5">
          <h3 className="mb-3 text-xl font-bold">Examples</h3>
          <div className="flex flex-col gap-3">
            {notes.examples.map((e) => (
              <div key={e.title} className="flex gap-3 rounded-2xl border-2 border-ink bg-paper p-3 text-ink">
                <Lightbulb className="mt-0.5 size-5 shrink-0" aria-hidden />
                <div>
                  <p className="font-bold">{e.title}</p>
                  <p className="text-[15px]">{e.explanation}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
