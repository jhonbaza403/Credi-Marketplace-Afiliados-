"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type AudienceData = {
  room: { id: string; title: string };
  polls: Array<{ id: string; question: string; allow_multiple: boolean }>;
  options: Array<{ id: string; poll_id: string; label: string; position: number }>;
  myVotes: Array<{ poll_id: string; option_id: string }>;
  questions: Array<{ id: string; question: string; status: string; answer: string | null }>;
};

export function LiveStudioAudience({ roomId, active }: { roomId: string; active: boolean }) {
  const [data, setData] = useState<AudienceData | null>(null);
  const [question, setQuestion] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!active || !roomId) return;
    const response = await fetch("/api/live/studio?audience=1&roomId=" + encodeURIComponent(roomId), { cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "No fue posible cargar la participación LIVE.");
    setData(body);
  }, [active, roomId]);

  useEffect(() => {
    let mounted = true;
    if (!active) { setData(null); return; }
    void load().catch(error => { if (mounted) setMessage(error instanceof Error ? error.message : "Error al cargar participación LIVE."); });
    const interval = window.setInterval(() => {
      void load().catch(error => { if (mounted) setMessage(error instanceof Error ? error.message : "Error al actualizar participación LIVE."); });
    }, 15000);
    return () => { mounted = false; window.clearInterval(interval); };
  }, [active, load]);

  async function act(payload: Record<string, unknown>) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/live/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, ...payload }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "No se pudo guardar tu participación.");
      await load();
      setMessage("Tu participación quedó registrada.");
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo completar la operación.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function ask(event: FormEvent) {
    event.preventDefault();
    const value = question.trim();
    if (!value) return;
    void act({ action: "question.ask", question: value }).then(ok => { if (ok) setQuestion(""); });
  }

  if (!active) return null;

  return (
    <section className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">Participación del público</p>
        <h2 className="mt-1 text-xl font-black">Encuestas y preguntas</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Vota en las encuestas abiertas y envía preguntas al anfitrión.</p>
      </div>
      {message && <p role="status" className="rounded-xl bg-[var(--surface-secondary)] p-3 text-sm">{message}</p>}
      {(data?.polls ?? []).map(poll => {
        const options = (data?.options ?? []).filter(option => option.poll_id === poll.id);
        const voted = (data?.myVotes ?? []).filter(vote => vote.poll_id === poll.id).map(vote => vote.option_id);
        return (
          <article key={poll.id} className="rounded-2xl border border-[var(--border)] p-4">
            <h3 className="font-bold">{poll.question}</h3>
            <p className="mt-1 text-xs text-[var(--muted)]">{poll.allow_multiple ? "Puedes seleccionar varias opciones." : "Selecciona una opción."}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {options.map(option => {
                const selected = voted.includes(option.id);
                return (
                  <button key={option.id} type="button" disabled={busy}
                    onClick={() => void act({ action: "poll.vote", pollId: poll.id, optionId: option.id })}
                    aria-pressed={selected}
                    className={"rounded-xl border px-3 py-3 text-left text-sm font-semibold disabled:opacity-50 " + (selected ? "border-[var(--primary)] bg-[var(--primary)]/10" : "border-[var(--border)] hover:bg-[var(--surface-secondary)]")}>
                    {option.label}{selected ? " · Tu voto" : ""}
                  </button>
                );
              })}
            </div>
          </article>
        );
      })}
      {!data?.polls?.length && <p className="rounded-xl bg-[var(--surface-secondary)] p-3 text-sm text-[var(--muted)]">No hay encuestas abiertas en este momento.</p>}
      <form onSubmit={ask} className="flex flex-col gap-2 sm:flex-row">
        <input value={question} onChange={event => setQuestion(event.target.value)} maxLength={1200} minLength={3} required
          placeholder="Escribe una pregunta para el anfitrión"
          className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-transparent px-3 py-3 text-sm" />
        <button disabled={busy || question.trim().length < 3} className="rounded-xl bg-[var(--primary)] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">Enviar pregunta</button>
      </form>
      <div className="space-y-2">
        {(data?.questions ?? []).map(item => (
          <article key={item.id} className="rounded-xl bg-[var(--surface-secondary)] p-3 text-sm">
            <p className="font-semibold">{item.question}</p>
            {item.answer && <p className="mt-2 border-l-2 border-[var(--primary)] pl-3 text-[var(--muted)]">{item.answer}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
