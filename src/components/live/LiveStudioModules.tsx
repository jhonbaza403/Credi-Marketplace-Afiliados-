"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

// API payloads are runtime-validated by the Studio route; keep this UI boundary intentionally dynamic.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRow = Record<string, any>;
type StudioData = { room: AnyRow; recordingEnabled: boolean; invites: AnyRow[]; guests: AnyRow[]; polls: AnyRow[]; pollResults: AnyRow[]; questions: AnyRow[]; scenes: AnyRow[]; sources: AnyRow[]; recordings: AnyRow[]; metrics: AnyRow[]; moderation: AnyRow[]; chatMessages: AnyRow[]; blockedKeywords: AnyRow[]; restrictions: AnyRow[] };

export function LiveStudioModules() {
  const [roomId, setRoomId] = useState("");
  const [data, setData] = useState<StudioData | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState("Sí\nNo");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sceneName, setSceneName] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [selectedScene, setSelectedScene] = useState("");
  const [sourceType, setSourceType] = useState<"camera" | "screen" | "image" | "video" | "browser" | "text" | "guest">("text");
  const [sourceUrl, setSourceUrl] = useState("");
  const [moderationKeyword, setModerationKeyword] = useState("");
  const [moderationReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (id: string) => {
    if (!id) return;
    const response = await fetch("/api/live/studio?roomId=" + encodeURIComponent(id), { cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "No se pudo cargar Studio.");
    setData(body);
  }, []);

  useEffect(() => {
    let active = true;
    void fetch("/api/live", { cache: "no-store" }).then(r => r.json()).then(body => {
      const room = body.rooms?.find((item: AnyRow) => item.status === "live") ?? body.rooms?.[0];
      if (active && room?.id) { setRoomId(room.id); return room.id; }
      return "";
    }).then(id => { if (active && id) return load(id); }).catch(error => {
      if (active) setMessage(error instanceof Error ? error.message : "No se pudieron cargar las salas.");
    });
    return () => { active = false; };
  }, [load]);

  async function act(payload: AnyRow) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/live/studio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roomId, ...payload }) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "La operación no pudo completarse.");
      await load(roomId);
      setMessage("Operación guardada.");
      return body.result;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error en Credi LIVE Studio.");
      return null;
    } finally { setBusy(false); }
  }

  function submit(event: FormEvent, callback: () => void) { event.preventDefault(); callback(); }

  if (!roomId) return <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6"><h2 className="text-xl font-black">Módulos de Studio</h2><p className="mt-2 text-sm text-[var(--muted)]">Crea una sala LIVE para habilitar invitados, encuestas, preguntas, escenas y métricas.</p></section>;

  return <section className="space-y-6">
    <header className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">Credi LIVE Studio</p><h2 className="mt-1 text-2xl font-black">Operaciones persistentes</h2><p className="mt-1 text-sm text-[var(--muted)]">{data?.room?.title ?? "Cargando sala…"}</p></div><button onClick={() => void load(roomId).catch(e => setMessage(e.message))} className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-bold">Actualizar</button></div>
      {message && <p role="status" className="mt-4 rounded-xl bg-[var(--surface-secondary)] p-3 text-sm">{message}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">{[["Invitados",data?.guests.length ?? 0],["Encuestas",data?.polls.length ?? 0],["Preguntas",data?.questions.length ?? 0],["Grabaciones",data?.recordings.length ?? 0]].map(([label,value])=><div key={String(label)} className="rounded-xl bg-[var(--surface-secondary)] p-4"><p className="text-xs text-[var(--muted)]">{label}</p><p className="mt-1 text-2xl font-black">{String(value)}</p></div>)}</div>
    </header>

    <div className="grid gap-5 lg:grid-cols-2">
      <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="text-lg font-black">Invitados y sala de espera</h3>
        <form className="mt-4 flex gap-2" onSubmit={e => submit(e, () => { void act({ action: "guest.invite", email }).then(result => { if (result?.inviteUrl) setInviteUrl(result.inviteUrl); }); setEmail(""); })}>
          <input aria-label="Correo del invitado" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="correo@ejemplo.com" className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"/>
          <button disabled={busy} className="rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white">Invitar</button>
        </form>
        {inviteUrl && <div className="mt-3 rounded-xl border border-[var(--primary)]/30 bg-[var(--surface-secondary)] p-3"><p className="text-xs font-bold">Enlace de invitación de un solo uso</p><a href={inviteUrl} target="_blank" rel="noreferrer" className="mt-1 block break-all text-xs text-[var(--primary)] underline">{inviteUrl}</a><button type="button" onClick={() => { void navigator.clipboard.writeText(inviteUrl).then(() => setMessage("Enlace de invitación copiado.")); }} className="mt-2 text-xs font-bold">Copiar enlace</button></div>}
        <div className="mt-4 space-y-2">{(data?.invites ?? []).map(invite=><div key={invite.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-secondary)] p-3 text-sm"><span className="min-w-0 truncate">{invite.invitee_email ?? invite.invitee_user_id} · {invite.status}</span>{invite.status==="pending"&&<button onClick={()=>void act({action:"guest.revoke",inviteId:invite.id})} className="text-xs font-bold text-rose-600">Revocar</button>}</div>)}</div>
        <div className="mt-3 space-y-2">{(data?.guests ?? []).map(guest=><div key={guest.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] p-3 text-sm"><span>{guest.user_id.slice(0,8)} · {guest.stage_status}</span>{guest.stage_status==="waiting"&&<button onClick={()=>void act({action:"guest.admit",guestId:guest.id,admitted:true})} className="font-bold text-[var(--primary)]">Admitir</button>}{["admitted","on_stage"].includes(guest.stage_status)&&<button onClick={()=>void act({action:"guest.admit",guestId:guest.id,admitted:false})} className="font-bold text-rose-600">Retirar</button>}</div>)}</div>
      </article>

      <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="text-lg font-black">Encuestas persistentes</h3>
        <form className="mt-4 space-y-2" onSubmit={e=>submit(e,()=>{void act({action:"poll.create",question:pollQuestion,options:pollOptions.split("\n").map(x=>x.trim()).filter(Boolean)});setPollQuestion("");})}>
          <input required value={pollQuestion} onChange={e=>setPollQuestion(e.target.value)} placeholder="Pregunta de la encuesta" className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"/>
          <textarea required value={pollOptions} onChange={e=>setPollOptions(e.target.value)} rows={3} placeholder="Una opción por línea" className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"/>
          <button disabled={busy} className="rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white">Crear encuesta</button>
        </form>
        <div className="mt-4 space-y-2">{(data?.polls ?? []).map(poll=><div key={poll.id} className="rounded-xl bg-[var(--surface-secondary)] p-3 text-sm"><div className="flex items-center justify-between gap-2"><span>{poll.question} · {poll.status}</span>{poll.status==="draft"?<button onClick={()=>void act({action:"poll.publish",pollId:poll.id})} className="font-bold text-[var(--primary)]">Publicar</button>:poll.status==="open"?<button onClick={()=>void act({action:"poll.close",pollId:poll.id})} className="font-bold text-rose-600">Cerrar</button>:null}</div><div className="mt-2 space-y-1">{(data?.pollResults ?? []).filter(option=>option.poll_id===poll.id).map(option=><div key={option.id} className="flex justify-between text-xs"><span>{option.label}</span><strong>{option.votes} votos</strong></div>)}</div></div>)}</div>
      </article>

      <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="text-lg font-black">Preguntas y respuestas</h3>
        <form className="mt-4 flex gap-2" onSubmit={e=>submit(e,()=>{void act({action:"question.ask",question});setQuestion("");})}>
          <input required value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Enviar pregunta de prueba" className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"/>
          <button disabled={busy} className="rounded-xl bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white">Enviar</button>
        </form>
        <div className="mt-4 space-y-3">{(data?.questions ?? []).map(item=><div key={item.id} className="rounded-xl bg-[var(--surface-secondary)] p-3 text-sm"><p>{item.question}</p><p className="mt-1 text-xs text-[var(--muted)]">{item.status}</p><div className="mt-2 flex flex-wrap gap-3">{item.status==="pending"&&<button onClick={()=>void act({action:"question.moderate",questionId:item.id,status:"approved"})} className="font-bold text-[var(--primary)]">Aprobar</button>}<button onClick={()=>void act({action:"question.moderate",questionId:item.id,status:"hidden"})} className="font-bold text-rose-600">Ocultar</button></div>{item.status!=="answered"&&<form className="mt-2 flex gap-2" onSubmit={e=>submit(e,()=>{void act({action:"question.answer",questionId:item.id,answer});setAnswer("");})}><input value={answer} onChange={e=>setAnswer(e.target.value)} required placeholder="Respuesta del anfitrión" className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5"/><button className="font-bold">Responder</button></form>}</div>)}</div>
      </article>

      <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="text-lg font-black">Escenas y fuentes</h3>
        <form className="mt-4 flex gap-2" onSubmit={e=>submit(e,()=>{void act({action:"scene.create",name:sceneName});setSceneName("");})}><input required value={sceneName} onChange={e=>setSceneName(e.target.value)} placeholder="Nombre de escena" className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"/><button className="rounded-xl bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white">Crear</button></form>
        <div className="mt-3 space-y-2">{(data?.scenes ?? []).map(scene=><div key={scene.id} className="rounded-xl bg-[var(--surface-secondary)] p-3"><div className="flex justify-between gap-2 text-sm"><span>{scene.name} {scene.is_active?"· Activa":""}</span><button onClick={()=>void act({action:"scene.activate",sceneId:scene.id})} className="font-bold text-[var(--primary)]">Activar</button></div><form className="mt-2 space-y-2" onSubmit={e=>submit(e,()=>{void act({action:"scene.source.add",sceneId:scene.id,sourceType,label:sourceLabel,config:sourceUrl?{url:sourceUrl}:{}});setSourceLabel("");setSourceUrl("");})}>
          <div className="flex gap-2"><select value={sourceType} onChange={e=>setSourceType(e.target.value as typeof sourceType)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs"><option value="text">Texto</option><option value="camera">Cámara</option><option value="screen">Pantalla</option><option value="image">Imagen (URL)</option><option value="video">Vídeo (URL)</option><option value="browser">Página web</option><option value="guest">Invitado</option></select><input required value={selectedScene===scene.id?sourceLabel:""} onFocus={()=>setSelectedScene(scene.id)} onChange={e=>{setSelectedScene(scene.id);setSourceLabel(e.target.value)}} placeholder="Nombre de la fuente" className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5 text-xs"/></div>
          {["image","video","browser"].includes(sourceType)&&<input required type="url" value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://…" className="w-full rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5 text-xs"/>}
          <button disabled={busy} className="text-xs font-bold">Añadir fuente</button>
        </form>
        <div className="mt-2 space-y-1">{(data?.sources ?? []).filter(source=>source.scene_id===scene.id).map(source=><div key={source.id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-2 py-1.5 text-xs"><span className="min-w-0 flex-1">{source.source_type} · {source.label} · {source.enabled?"Activa":"Pausada"}</span><button type="button" disabled={busy} onClick={()=>void act({action:"scene.source.toggle",sourceId:source.id,enabled:!source.enabled})} className="font-bold text-[var(--primary)]">{source.enabled?"Pausar":"Activar"}</button><button type="button" disabled={busy} onClick={()=>void act({action:"scene.source.remove",sourceId:source.id})} className="font-bold text-rose-600">Quitar</button></div>)}</div></div>)}</div>
        <p className="mt-3 text-xs text-[var(--muted)]">Las escenas y fuentes quedan guardadas en Supabase. Su composición visual aún requiere el motor de escenas del cliente de producción.</p>
      </article>

      <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="text-lg font-black">Moderación efectiva y auditoría</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">Los bloqueos se guardan en Supabase, se aplican al chat y las restricciones revocan la conexión LiveKit activa del participante.</p>
        <form className="mt-3 flex gap-2" onSubmit={e=>submit(e,()=>{void act({action:"moderation.apply",actionType:"block_keyword",keyword:moderationKeyword,reason:moderationReason});setModerationKeyword("");})}>
          <input required maxLength={80} value={moderationKeyword} onChange={e=>setModerationKeyword(e.target.value)} placeholder="Palabra o frase bloqueada" className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"/>
          <button disabled={busy} className="rounded-xl bg-[var(--primary)] px-3 py-2 text-xs font-bold text-white">Bloquear</button>
        </form>
        <div className="mt-2 flex flex-wrap gap-2">{(data?.blockedKeywords ?? []).map(item=><span key={item.keyword} className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-secondary)] px-3 py-1 text-xs">{item.keyword}<button aria-label={"Desbloquear "+item.keyword} onClick={()=>void act({action:"moderation.apply",actionType:"unblock_keyword",keyword:item.keyword})} className="font-black text-rose-600">×</button></span>)}</div>
        <div className="mt-4 space-y-2">
          <h4 className="text-sm font-bold">Mensajes recientes</h4>
          {(data?.chatMessages ?? []).map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-secondary)] p-3 text-xs"><span className="min-w-0 flex-1"><strong>{String(item.sender_id).slice(0,8)}</strong> · {item.body}</span><div className="flex gap-2"><button disabled={busy} onClick={()=>void act({action:"moderation.apply",actionType:"timeout",targetUserId:item.sender_id,durationSeconds:300,reason:moderationReason||"Timeout de 5 minutos"})} className="font-bold text-amber-700">Silenciar 5 min</button><button disabled={busy} onClick={()=>void act({action:"moderation.apply",actionType:"ban",targetUserId:item.sender_id,reason:moderationReason||"Bloqueo del anfitrión"})} className="font-bold text-rose-600">Bloquear usuario</button><button disabled={busy} onClick={()=>void act({action:"moderation.apply",actionType:"delete_message",messageId:item.id,reason:"Mensaje retirado por moderación"})} className="font-bold">Eliminar</button></div></div>)}
          {!data?.chatMessages?.length&&<p className="text-xs text-[var(--muted)]">No hay mensajes recientes para moderar.</p>}
        </div>
        <div className="mt-4 space-y-2">
          <h4 className="text-sm font-bold">Restricciones activas</h4>
          {(data?.restrictions ?? []).map(item=><div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] p-3 text-xs"><span>{String(item.user_id).slice(0,8)} · {item.restriction_type}{item.expires_at? " hasta "+new Date(item.expires_at).toLocaleString():" · permanente"}</span><button disabled={busy} onClick={()=>void act({action:"moderation.apply",actionType:"unban",targetUserId:item.user_id,reason:"Restricción retirada por anfitrión"})} className="font-bold text-[var(--primary)]">Levantar</button></div>)}
        </div>
        <div className="mt-4 space-y-2">{(data?.moderation ?? []).slice(0,8).map(item=><div key={item.id} className="rounded-lg bg-[var(--surface-secondary)] p-3 text-xs">{item.action} · {item.reason ?? "Sin motivo"} · {new Date(item.created_at).toLocaleString()}</div>)}</div>
      </article>

      <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="text-lg font-black">LIVE Center · datos observados</h3>
        <div className="mt-3 grid grid-cols-2 gap-3"><div className="rounded-xl bg-[var(--surface-secondary)] p-4"><p className="text-xs text-[var(--muted)]">Espectadores actuales</p><p className="text-2xl font-black">{data?.room?.viewer_count ?? 0}</p></div><div className="rounded-xl bg-[var(--surface-secondary)] p-4"><p className="text-xs text-[var(--muted)]">Pico registrado</p><p className="text-2xl font-black">{data?.room?.viewer_peak ?? 0}</p></div></div>
        <p className="mt-3 text-xs text-[var(--muted)]">Los espectadores conectados se cuentan desde los eventos de participantes de LiveKit; el pico y las capturas quedan persistidos cuando llegan webhooks firmados.</p>
        <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong>{data?.recordingEnabled ? "Grabación Egress habilitada." : "Grabación Egress desactivada: falta configurar R2."}</strong>
              <p className="mt-1 text-[var(--muted)]">{data?.recordingEnabled
                ? "Los archivos se guardan en almacenamiento privado y el replay se entrega mediante URL firmada."
                : "El servidor mantiene bloqueado el inicio de grabaciones mientras falten las credenciales y el bucket de almacenamiento privado."}</p>
            </div>
            {data?.recordingEnabled && data?.room?.status === "live" && !(data?.recordings ?? []).some(rec => ["starting","recording","processing"].includes(rec.status)) &&
              <button type="button" disabled={busy} onClick={() => void act({ action: "recording.start" })} className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-black text-white disabled:opacity-50">Iniciar grabación</button>}
          </div>
        </div>
        <h4 className="mt-4 font-bold">Métricas LiveKit observadas</h4>{(data?.metrics ?? []).slice(0,5).map(metric=><div key={metric.id} className="mt-2 rounded-lg bg-[var(--surface-secondary)] p-2 text-xs">{metric.concurrent_viewers} espectadores · pico {metric.viewer_peak} · {new Date(metric.captured_at).toLocaleString()}</div>)}<h4 className="mt-4 font-bold">Grabaciones y replay privado</h4>{(data?.recordings ?? []).map(rec=><div key={rec.id} className="mt-2 rounded-lg bg-[var(--surface-secondary)] p-3 text-xs"><div className="flex flex-wrap items-center justify-between gap-2"><span>{rec.status} · {rec.egress_id ?? "Egress no asignado"}</span>{["starting","recording","processing"].includes(rec.status)&&<button onClick={()=>void act({action:"recording.stop",egressId:rec.egress_id})} className="font-bold text-rose-600">Detener</button>}</div>{rec.signed_playback_url&&<div className="mt-3 space-y-2"><video src={rec.signed_playback_url} controls playsInline className="w-full rounded-lg"/><a href={rec.signed_playback_url} target="_blank" rel="noreferrer" className="font-bold text-[var(--primary)]">Abrir replay seguro</a></div>}</div>)}
        {!data?.recordings?.length&&<p className="mt-2 text-xs text-[var(--muted)]">Todavía no hay grabaciones registradas.</p>}
      </article>
    </div>
  </section>;
}
