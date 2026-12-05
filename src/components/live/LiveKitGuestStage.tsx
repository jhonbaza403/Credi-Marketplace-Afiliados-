"use client";

import { useEffect, useRef, useState } from "react";
import { createLocalTracks, Room, RoomEvent, Track, VideoPresets } from "livekit-client";

export function LiveKitGuestStage({ roomId }: { roomId: string }) {
  const roomRef = useRef<Room | null>(null);
  const tracksRef = useRef<Awaited<ReturnType<typeof createLocalTracks>>>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mountedRef = useRef(true);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [microphoneOn, setMicrophoneOn] = useState(true);
  const [status, setStatus] = useState("Esperando conexión del invitado.");

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const room = roomRef.current;
      roomRef.current = null;
      void room?.disconnect();
      for (const track of tracksRef.current) {
        track.detach();
        track.stop();
      }
      tracksRef.current = [];
    };
  }, []);

  async function connect() {
    if (busy || connected) return;
    setBusy(true);
    setStatus("Verificando admisión del anfitrión…");
    try {
      const response = await fetch("/api/live/transport", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, mode: "guest" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "El anfitrión todavía no ha habilitado tu conexión.");

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        publishDefaults: { simulcast: true, videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360] },
      });
      room.on(RoomEvent.Reconnecting, () => setStatus("Recuperando conexión…"));
      room.on(RoomEvent.Reconnected, () => setStatus("Conexión recuperada."));
      room.on(RoomEvent.Disconnected, () => {
        setConnected(false);
        setStatus("Desconectado de la sala.");
      });
      roomRef.current = room;
      await room.connect(data.serverUrl, data.token);
      if (!mountedRef.current) {
        await room.disconnect();
        if (roomRef.current === room) roomRef.current = null;
        return;
      }
      setStatus("Solicitando cámara y micrófono…");
      const tracks = await createLocalTracks({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: { facingMode: "user", resolution: VideoPresets.h720.resolution },
      });
      if (!mountedRef.current) {
        for (const track of tracks) track.stop();
        await room.disconnect();
        if (roomRef.current === room) roomRef.current = null;
        return;
      }
      tracksRef.current = tracks;
      const video = tracks.find(track => track.kind === Track.Kind.Video);
      if (video && videoRef.current) video.attach(videoRef.current);
      for (const track of tracks) {
        if (!mountedRef.current) {
          await room.disconnect();
          for (const localTrack of tracks) localTrack.stop();
          if (roomRef.current === room) roomRef.current = null;
          return;
        }
        if (track.kind === Track.Kind.Video) {
          await room.localParticipant.publishTrack(track, {
            source: Track.Source.Camera,
            simulcast: true,
            videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
          });
        } else {
          await room.localParticipant.publishTrack(track, { source: Track.Source.Microphone });
        }
      }
      if (!mountedRef.current) {
        await room.disconnect();
        for (const track of tracks) track.stop();
        if (roomRef.current === room) roomRef.current = null;
        return;
      }
      setConnected(true);
      setCameraOn(true);
      setMicrophoneOn(true);
      setStatus("Conectado al escenario Credi LIVE.");
    } catch (error) {
      const room = roomRef.current;
      roomRef.current = null;
      await room?.disconnect();
      for (const track of tracksRef.current) { track.detach(); track.stop(); }
      tracksRef.current = [];
      if (!mountedRef.current) return;
      setConnected(false);
      setStatus(error instanceof Error ? error.message : "No fue posible conectar al escenario.");
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    try {
      const room = roomRef.current;
      roomRef.current = null;
      await room?.disconnect();
      for (const track of tracksRef.current) { track.detach(); track.stop(); }
      tracksRef.current = [];
      setConnected(false);
      setStatus("Has salido del escenario. Puedes volver a solicitar acceso mientras sigas admitido.");
    } finally { setBusy(false); }
  }

  async function toggleCamera() {
    if (!roomRef.current || busy) return;
    setBusy(true);
    try {
      await roomRef.current.localParticipant.setCameraEnabled(!cameraOn);
      setCameraOn(value => !value);
    } catch (error) { setStatus(error instanceof Error ? error.message : "No se pudo cambiar la cámara."); }
    finally { setBusy(false); }
  }

  async function toggleMicrophone() {
    if (!roomRef.current || busy) return;
    setBusy(true);
    try {
      await roomRef.current.localParticipant.setMicrophoneEnabled(!microphoneOn);
      setMicrophoneOn(value => !value);
    } catch (error) { setStatus(error instanceof Error ? error.message : "No se pudo cambiar el micrófono."); }
    finally { setBusy(false); }
  }

  return (
    <section className="mt-6 space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">Escenario de invitado</p>
        <p role="status" className="mt-1 text-sm">{status}</p>
      </div>
      {connected && <video ref={videoRef} muted autoPlay playsInline className="aspect-video w-full rounded-xl bg-slate-950 object-contain" />}
      <div className="flex flex-wrap gap-2">
        {!connected
          ? <button type="button" disabled={busy} onClick={() => void connect()} className="rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? "Conectando…" : "Conectar cámara y micrófono"}</button>
          : <>
              <button type="button" disabled={busy} onClick={() => void toggleMicrophone()} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-bold">{microphoneOn ? "Silenciar micrófono" : "Activar micrófono"}</button>
              <button type="button" disabled={busy} onClick={() => void toggleCamera()} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-bold">{cameraOn ? "Apagar cámara" : "Activar cámara"}</button>
              <button type="button" disabled={busy} onClick={() => void disconnect()} className="rounded-xl bg-rose-600 px-3 py-2 text-sm font-bold text-white">Salir del escenario</button>
            </>}
      </div>
      <p className="text-xs text-[var(--muted)]">El anfitrión controla la admisión y puede retirar al invitado. El navegador solicitará permiso para cámara y micrófono.</p>
    </section>
  );
}
