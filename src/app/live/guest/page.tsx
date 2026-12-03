"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LiveKitGuestStage } from "@/components/live/LiveKitGuestStage";

export default function LiveGuestInvitePage() {
  const params = useSearchParams();
  const token = params.get("invite") ?? "";
  const acceptedToken = useRef("");
  const [status, setStatus] = useState<"checking" | "accepted" | "error">("checking");
  const [message, setMessage] = useState("Validando tu invitación segura…");
  const [roomId, setRoomId] = useState("");
  const [stageStatus, setStageStatus] = useState<"waiting" | "admitted" | "on_stage" | "removed" | "left" | "unknown">("unknown");

  useEffect(() => {
    let active = true;
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      setStatus("error");
      setMessage("El enlace de invitación no es válido.");
      return;
    }
    if (acceptedToken.current === token) return;
    acceptedToken.current = token;
    void fetch("/api/live/studio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "guest.accept", inviteToken: token }),
      cache: "no-store",
    }).then(async response => {
      if (response.status === 401) {
        window.location.assign("/login?next=" + encodeURIComponent("/live/guest?invite=" + token));
        return null;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "No se pudo aceptar la invitación.");
      if (active) {
        const nextRoomId = data.result?.room_id;
        if (!nextRoomId) throw new Error("La invitación fue aceptada, pero no se recibió la sala.");
        setRoomId(nextRoomId);
        setStatus("accepted");
        setMessage("Invitación aceptada. Consultando la sala de espera…");
      }
      return data;
    }).catch(error => {
      if (active) {
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "No se pudo aceptar la invitación.");
      }
    });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (status !== "accepted" || !roomId) return;
    let active = true;
    const refresh = async () => {
      const response = await fetch("/api/live/studio?guest=1&roomId=" + encodeURIComponent(roomId), { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "No se pudo consultar tu estado de invitado.");
      if (!active) return;
      const nextStatus = data.guest?.stage_status ?? "unknown";
      setStageStatus(nextStatus);
      if (nextStatus === "waiting") setMessage("Estás en la sala de espera. El anfitrión debe admitirte antes de conectar cámara y micrófono.");
      else if (nextStatus === "admitted" || nextStatus === "on_stage") setMessage("El anfitrión te admitió. Ya puedes conectarte al escenario.");
      else if (nextStatus === "removed") setMessage("El anfitrión retiró tu acceso al escenario.");
      else if (nextStatus === "left") setMessage("Tu participación en el escenario terminó.");
    };
    void refresh().catch(error => { if (active) setMessage(error instanceof Error ? error.message : "No se pudo consultar el estado."); });
    const interval = window.setInterval(() => {
      void refresh().catch(error => { if (active) setMessage(error instanceof Error ? error.message : "No se pudo actualizar el estado."); });
    }, 5000);
    return () => { active = false; window.clearInterval(interval); };
  }, [status, roomId]);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-16">
      <section className="w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-xl">
        <p className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">Credi LIVE · Invitación de invitado</p>
        <h1 className="mt-3 text-3xl font-black">Acceso a la sala</h1>
        <p role="status" aria-live="polite" className="mt-4 text-sm leading-7 text-[var(--muted)]">{message}</p>
        {status === "accepted" && <p className="mt-5 rounded-xl bg-[var(--surface-secondary)] p-3 text-sm">Estado: {stageStatus === "unknown" ? "consultando" : stageStatus}.</p>}
        {status === "accepted" && (stageStatus === "admitted" || stageStatus === "on_stage") && <LiveKitGuestStage roomId={roomId} />}
        {status === "error" && <p className="mt-5 rounded-xl bg-rose-500/10 p-3 text-sm">Comprueba que iniciaste sesión con la cuenta o correo invitado y que el enlace no haya expirado.</p>}
        <Link href="/live" className="mt-7 inline-flex rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white">Ir a Credi LIVE</Link>
      </section>
    </main>
  );
}
