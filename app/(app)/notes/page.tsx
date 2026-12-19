"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BookmarkCheck, BookmarkPlus, BookOpenText, Search, Sparkles, Trash2 } from "lucide-react";
import type { EducationLevel, NotesContent, SavedNote } from "@/types";
import { newId, useData } from "@/components/providers/data-provider";
import { friendly, postJson } from "@/lib/api-client";
import { relativeTime } from "@/lib/stats";
import { NotesView } from "@/components/notes/notes-view";
import { Segmented, TopicField } from "@/components/topic-form";
import { LEVELS } from "@/components/profile/profile-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, LoadingState, PageHeader, TypingDots } from "@/components/states";

export default function NotesPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Notes />
    </Suspense>
  );
}

function Notes() {
  const { data, update } = useData();
  const profile = data.profile!;
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("open");

  const [topic, setTopic] = useState(params.get("topic") ?? "");
  const [level, setLevel] = useState<EducationLevel>(profile.level);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ topic: string; level: EducationLevel; content: NotesContent } | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const opened = openId ? data.notes.find((n) => n.id === openId) : undefined;

  useEffect(() => {
    if (openId) window.scrollTo({ top: 0 });
  }, [openId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...data.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (!q) return list;
    return list.filter(
      (n) =>
        n.topic.toLowerCase().includes(q) ||
        n.content.title.toLowerCase().includes(q) ||
        n.content.tldr.toLowerCase().includes(q),
    );
  }, [data.notes, query]);

  async function generate() {
    const t = topic.trim();
    if (!t || loading) return;
    setLoading(true);
    setError(null);
    setDraft(null);
    setSavedId(null);
    try {
      const content = await postJson<NotesContent>("/api/ai/notes", { topic: t, level });
      setDraft({ topic: t, level, content });
    } catch (e) {
      setError(friendly(e));
    } finally {
      setLoading(false);
    }
  }

  function save() {
    if (!draft || savedId) return;
    const note: SavedNote = {
      id: newId(),
      topic: draft.topic,
      level: draft.level,
      content: draft.content,
      createdAt: new Date().toISOString(),
    };
    update((d) => ({ ...d, notes: [note, ...d.notes] }));
    setSavedId(note.id);
  }

  function remove(id: string) {
    update((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) }));
    if (openId === id) router.push("/notes");
  }

  // ----- Viewing a saved note -----
  if (openId) {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <Button variant="ghost" onClick={() => router.push("/notes")}>
            <ArrowLeft aria-hidden /> All notes
          </Button>
        </div>
        {opened ? (
          <NotesView
            notes={opened.content}
            actions={
              <Button variant="outline" size="sm" onClick={() => remove(opened.id)}>
                <Trash2 aria-hidden /> Delete
              </Button>
            }
          />
        ) : (
          <EmptyState title="That note isn't here">
            It may have been deleted or cleared from this device.
          </EmptyState>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Notes" subtitle="Any topic in, clean cheat sheet out." />

      <form
        className="card-chunky flex flex-col gap-5 p-5 md:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void generate();
        }}
      >
        <TopicField
          id="notes-topic"
          value={topic}
          onChange={setTopic}
          subjects={profile.subjects}
          placeholder="e.g. The French Revolution, Newton's laws, SQL joins"
        />
        <Segmented
          label="Level"
          value={level}
          onChange={setLevel}
          options={LEVELS.map((l) => ({ value: l.value, label: l.label }))}
        />
        <div>
          <Button type="submit" size="lg" disabled={!topic.trim() || loading}>
            <Sparkles aria-hidden /> {loading ? "Writing…" : "Make my notes"}
          </Button>
        </div>
      </form>

      {loading && (
        <div className="card-flat p-5">
          <TypingDots label="Writing your cheat sheet…" />
        </div>
      )}
      {error && <ErrorState message={error} onRetry={() => void generate()} />}

      {draft && !loading && (
        <div className="flex flex-col gap-3">
          <span className="sticker bg-butter self-start">live AI</span>
          <NotesView
            notes={draft.content}
            actions={
              <Button size="sm" onClick={save} disabled={!!savedId}>
                {savedId ? <BookmarkCheck aria-hidden /> : <BookmarkPlus aria-hidden />}
                {savedId ? "Saved" : "Save notes"}
              </Button>
            }
          />
        </div>
      )}

      <section aria-labelledby="saved-h" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="saved-h" className="text-2xl font-bold">
            Saved notes {data.notes.length > 0 && <span className="text-muted-foreground">({data.notes.length})</span>}
          </h2>
          {data.notes.length > 0 && (
            <div className="relative w-full sm:w-72">
              <label htmlFor="notes-search" className="sr-only">
                Search saved notes
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
              <Input
                id="notes-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes"
                className="pl-9"
              />
            </div>
          )}
        </div>

        {data.notes.length === 0 ? (
          <EmptyState
            icon={<BookOpenText className="size-7" aria-hidden />}
            title="No notes yet."
          >
            Pick a topic and let&apos;s make your first cheat sheet.
          </EmptyState>
        ) : filtered.length === 0 ? (
          <p className="text-muted-foreground">Nothing matches &ldquo;{query}&rdquo;.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {filtered.map((n) => (
              <li key={n.id} className="card-chunky flex flex-col gap-2 p-4">
                <button
                  type="button"
                  onClick={() => router.push(`/notes?open=${n.id}`)}
                  className="rounded-xl text-left"
                >
                  <p className="text-xs font-bold text-muted-foreground uppercase">
                    {n.level} · {relativeTime(n.createdAt)}
                  </p>
                  <h3 className="text-lg font-bold">{n.content.title}</h3>
                  <p className="line-clamp-2 text-[15px] text-muted-foreground">{n.content.tldr}</p>
                </button>
                <div className="mt-auto flex gap-2 pt-1">
                  <Button size="sm" variant="secondary" onClick={() => router.push(`/notes?open=${n.id}`)}>
                    Open
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`Delete notes on ${n.topic}`} onClick={() => remove(n.id)}>
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
