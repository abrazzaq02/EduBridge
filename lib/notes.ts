import type { NotesContent } from "@/types";

/** Plain-text rendering used for Copy and Download .txt. */
export function notesToText(n: NotesContent): string {
  const lines: string[] = [n.title.toUpperCase(), "", `TL;DR: ${n.tldr}`, ""];
  for (const s of n.sections) {
    lines.push(`## ${s.heading}`, s.summary, ...s.keyPoints.map((k) => `  • ${k}`), "");
  }
  if (n.definitions.length) {
    lines.push("## Key terms", ...n.definitions.map((d) => `  • ${d.term}: ${d.definition}`), "");
  }
  if (n.examples.length) {
    lines.push("## Examples");
    for (const e of n.examples) lines.push(`  ▸ ${e.title}`, `    ${e.explanation}`);
    lines.push("");
  }
  lines.push("Made with EduBridge");
  return lines.join("\n");
}

export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "notes"
  );
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
