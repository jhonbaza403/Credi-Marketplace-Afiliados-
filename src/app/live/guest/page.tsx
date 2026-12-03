"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function LiveGuestInvitePage() {
  const params = useSearchParams();
  const token = params.get("invite") ?? "";
  const [status, setStatus] = useState<"checking" | "accepted" | "error">("checking");
  const [message, setMessage] = useState("Validando tu invitación segura…");

  useEffect(() => {
    let active = true;
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      setStatus("error");
      setMessage("El enlace de invitación no es válido.");
      return;
    }
    void fetch("/api/live/studio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "guest.accept", inviteToken: token }),
      cache: "no-store",
    }).then(async response => {
      if (response.status === 401) {
        window.location.assign("/login?next=" + encodeURIComponent("/live/guest?invite=" + token));
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "No se pudo aceptar la invitación.");
      if (active) {
        setStatus("accepted");
        setMessage("Invitación aceptada. Ya estás en la sala de espera; el anfitrión debe admitirte al escenario.");
      }
    }).catch(error => {
      if (active) {
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "No se pudo aceptar la invitación.");
      }
    });
    return () => { active = false; };
  }, [token]);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-16">
      <section className="w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-xl">
        <p className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">Credi LIVE · Invitación de invitado</p>
        <h1 className="mt-3 text-3xl font-black">Acceso a la sala</h1>
        <p role="status" aria-live="polite" className="mt-4 text-sm leading-7 text-[var(--muted)]">{message}</p>
        {status === "accepted" && <p className="mt-5 rounded-xl bg-emerald-500/10 p-3 text-sm">Estado: esperando admisión del anfitrión.</p>}
        {status === "error" && <p className="mt-5 rounded-xl bg-rose-500/10 p-3 text-sm">Revisa que hayas iniciado sesión con la cuenta o correo invitado y que el enlace no haya expirado.</p>}
        <Link href="/live" className="mt-7 inline-flex rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white">Ir a Credi LIVE</Link>
      </section>
    </main>
  );
}
