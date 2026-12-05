'use client'

import { useEffect, useRef, useState } from 'react'
import { ConnectionQuality, createLocalTracks, Room, RoomEvent, Track, VideoPresets } from 'livekit-client'

type PublisherMode = 'mobile' | 'desktop'
type WhipCredentials = { url: string; streamKey: string; ingressId: string }
type SceneSource = { id: string; source_type: 'camera' | 'screen' | 'image' | 'video' | 'browser' | 'text' | 'guest'; label: string; enabled: boolean; config: Record<string, unknown> }
type CompositorSource = { source: SceneSource; element: HTMLImageElement | HTMLVideoElement | null }

export function LiveKitTransportPanel({ roomId, sources = [] }: { roomId: string; sources?: SceneSource[] }) {
  const [busy, setBusy] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [cameraEnabled, setCameraEnabled] = useState(true)
  const [microphoneEnabled, setMicrophoneEnabled] = useState(true)
  const [screenSharing, setScreenSharing] = useState(false)
  const [publisherStatus, setPublisherStatus] = useState('Sin conexión')
  const [publisherQuality, setPublisherQuality] = useState('Sin medir')
  const [message, setMessage] = useState('')
  const [whip, setWhip] = useState<WhipCredentials | null>(null)
  const [copyStatus, setCopyStatus] = useState('')
  const roomRef = useRef<Room | null>(null)
  const tracksRef = useRef<Awaited<ReturnType<typeof createLocalTracks>>>([])
  const previewRef = useRef<HTMLVideoElement>(null)
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null)
  const screenVideoRef = useRef<HTMLVideoElement | null>(null)
  const screenStreamRef = useRef<MediaStream | null>(null)
  const compositeTrackRef = useRef<MediaStreamTrack | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const guestVideosRef = useRef<Map<string, HTMLVideoElement>>(new Map())
  const sourceElementsRef = useRef<CompositorSource[]>([])

  useEffect(() => {
    sourceElementsRef.current.forEach(item => { if (item.element instanceof HTMLVideoElement) item.element.pause() })
    sourceElementsRef.current = sources.filter(source => source.enabled).map(source => {
      const rawUrl = typeof source.config?.url === 'string' ? source.config.url : ''
      let safeUrl = ''
      try { const parsed = new URL(rawUrl); if (parsed.protocol === 'https:') safeUrl = parsed.toString() } catch { /* invalid URL */ }
      if (!safeUrl || !['image', 'video'].includes(source.source_type)) return { source, element: null }
      if (source.source_type === 'image') {
        const image = new Image()
        image.crossOrigin = 'anonymous'
        image.src = safeUrl
        return { source, element: image }
      }
      const video = document.createElement('video')
      video.crossOrigin = 'anonymous'
      video.autoplay = true
      video.loop = true
      video.muted = true
      video.playsInline = true
      video.src = safeUrl
      void video.play().catch(() => undefined)
      return { source, element: video }
    })
    return () => {
      sourceElementsRef.current.forEach(item => { if (item.element instanceof HTMLVideoElement) { item.element.pause(); item.element.removeAttribute('src'); item.element.load() } })
      sourceElementsRef.current = []
    }
  }, [sources])

  useEffect(() => {
    return () => {
      const room = roomRef.current
      roomRef.current = null
      void room?.disconnect()
      if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
      compositeTrackRef.current?.stop()
      compositeTrackRef.current = null
      screenStreamRef.current?.getTracks().forEach(track => track.stop())
      screenStreamRef.current = null
      screenVideoRef.current?.pause()
      if (screenVideoRef.current) screenVideoRef.current.srcObject = null
      screenVideoRef.current = null
      cameraVideoRef.current?.pause()
      if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null
      cameraVideoRef.current = null
      guestVideosRef.current.forEach(video => {
        video.pause()
        video.srcObject = null
      })
      guestVideosRef.current.clear()
      for (const track of tracksRef.current) {
        track.detach()
        track.stop()
      }
      tracksRef.current = []
    }
  }, [])

  async function startPublisher(nextMode: PublisherMode) {
    if (busy || publishing) return
    setBusy(true)
    setMessage('')
    setPublisherStatus('Solicitando acceso seguro…')
    try {
      const response = await fetch('/api/live/transport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId, mode: nextMode }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'No fue posible autorizar el publicador.')

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        publishDefaults: {
          simulcast: true,
          videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
        },
      })
      room.on(RoomEvent.ConnectionQualityChanged, (quality, participant) => {
        if (participant.identity !== room.localParticipant.identity) return
        const qualityLabel = {
          [ConnectionQuality.Excellent]: 'Excelente',
          [ConnectionQuality.Good]: 'Buena',
          [ConnectionQuality.Poor]: 'Débil',
          [ConnectionQuality.Lost]: 'Perdida',
          [ConnectionQuality.Unknown]: 'Sin medir',
        }[quality] ?? 'Sin medir'
        setPublisherQuality(qualityLabel)
        if (quality === ConnectionQuality.Lost) {
          setPublisherStatus('Conexión perdida · intentando recuperar…')
        } else if (quality === ConnectionQuality.Poor) {
          setPublisherStatus('Red débil · adaptando la calidad…')
        } else if (quality === ConnectionQuality.Good || quality === ConnectionQuality.Excellent) {
          setPublisherStatus('WebRTC conectado')
        }
      })
      room.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
        if (track.kind !== Track.Kind.Video) return
        const video = document.createElement('video')
        video.autoplay = true
        video.muted = true
        video.playsInline = true
        track.attach(video)
        void video.play().catch(() => undefined)
        guestVideosRef.current.set(participant.identity, video)
      })
      room.on(RoomEvent.TrackUnsubscribed, (_track, _publication, participant) => {
        const video = guestVideosRef.current.get(participant.identity)
        video?.pause()
        if (video) video.srcObject = null
        guestVideosRef.current.delete(participant.identity)
      })
      room.on(RoomEvent.Reconnecting, () => setPublisherStatus('Recuperando conexión e ICE…'))
      room.on(RoomEvent.Reconnected, () => setPublisherStatus('Conexión WebRTC recuperada'))
      room.on(RoomEvent.Disconnected, () => {
        setPublishing(false)
        setPublisherStatus('Desconectado')
      })

      await room.connect(data.serverUrl, data.token)
      roomRef.current = room
      setPublisherStatus('Solicitando cámara y micrófono…')
      const tracks = await createLocalTracks({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: { facingMode: 'user', resolution: VideoPresets.h720.resolution },
      })
      tracksRef.current = tracks

      const videoTrack = tracks.find((track) => track.kind === Track.Kind.Video)
      if (videoTrack && previewRef.current) videoTrack.attach(previewRef.current)

      const cameraTrack = tracks.find(track => track.kind === Track.Kind.Video)
      if (cameraTrack) {
        const cameraVideo = document.createElement('video')
        cameraVideo.autoplay = true
        cameraVideo.muted = true
        cameraVideo.playsInline = true
        cameraTrack.attach(cameraVideo)
        cameraVideoRef.current = cameraVideo
        await cameraVideo.play().catch(() => undefined)
        const canvas = document.createElement('canvas')
        canvas.width = 1280
        canvas.height = 720
        const context = canvas.getContext('2d')
        if (!context) throw new Error('LIVE_COMPOSITOR_CANVAS_UNAVAILABLE')
        const draw = () => {
          context.fillStyle = '#080d18'
          context.fillRect(0, 0, canvas.width, canvas.height)
          const screen = screenVideoRef.current
          const camera = cameraVideoRef.current
          const hasScreen = !!screen && screen.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
          if (hasScreen) context.drawImage(screen!, 0, 0, canvas.width, canvas.height)
          else if (camera && camera.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) context.drawImage(camera, 0, 0, canvas.width, canvas.height)
          if (hasScreen && camera && camera.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            context.fillStyle = '#fff'
            context.fillRect(966, 34, 280, 164)
            context.drawImage(camera, 972, 40, 268, 152)
          }
          const guests = [...guestVideosRef.current.entries()].filter(([identity, video]) => identity.startsWith('credi-guest-') && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA)
          const tileWidth = guests.length ? Math.min(280, (canvas.width - 48) / Math.min(guests.length, 4)) : 0
          guests.slice(0, 4).forEach(([, video], index) => {
            const x = 24 + index * (tileWidth + 12)
            const y = hasScreen ? 520 : 24
            context.fillStyle = '#fff'
            context.fillRect(x - 3, y - 3, tileWidth + 6, 162)
            context.drawImage(video, x, y, tileWidth, 156)
          })
          const mediaSources = sourceElementsRef.current.filter(item => {
            const element = item.element
            if (!element) return false
            return element instanceof HTMLVideoElement
              ? element.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
              : element.complete && element.naturalWidth > 0
          })
          mediaSources.slice(0, 3).forEach((item, index) => {
            const x = 24 + index * 230
            const y = hasScreen ? 220 : 24
            const element = item.element!
            context.fillStyle = '#fff'
            context.fillRect(x - 3, y - 3, 214, 142)
            context.drawImage(element, x, y, 208, 136)
            context.fillStyle = 'rgba(0,0,0,.72)'
            context.fillRect(x, y + 110, 208, 26)
            context.fillStyle = '#fff'
            context.font = 'bold 14px sans-serif'
            context.fillText(item.source.label.slice(0, 26), x + 8, y + 128)
          })
          sourceElementsRef.current.filter(item => item.source.source_type === 'text').slice(0, 2).forEach((item, index) => {
            const text = typeof item.source.config?.text === 'string' ? item.source.config.text : item.source.label
            const y = hasScreen ? 420 + index * 44 : 64 + index * 44
            context.font = 'bold 28px sans-serif'
            const width = Math.min(900, context.measureText(text).width + 32)
            context.fillStyle = 'rgba(0,0,0,.72)'
            context.fillRect(24, y, width, 40)
            context.fillStyle = '#fff'
            context.fillText(text.slice(0, 100), 40, y + 28)
          })
          animationFrameRef.current = requestAnimationFrame(draw)
        }
        draw()
        const outputTrack = canvas.captureStream(30).getVideoTracks()[0]
        if (!outputTrack) throw new Error('LIVE_COMPOSITOR_TRACK_UNAVAILABLE')
        compositeTrackRef.current = outputTrack
        await room.localParticipant.publishTrack(outputTrack, {
          source: Track.Source.Camera,
          simulcast: true,
          videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
        })
      }
      for (const track of tracks) {
        if (track.kind === Track.Kind.Audio) await room.localParticipant.publishTrack(track, { source: Track.Source.Microphone })
      }

      setPublishing(true)
      setCameraEnabled(true)
      setMicrophoneEnabled(true)
      setScreenSharing(false)
      setPublisherStatus(nextMode === 'mobile' ? 'Móvil WebRTC · publicando' : 'PC WebRTC · publicando')
      setMessage('Señal publicada directamente en LiveKit Edge. El SDK gestiona la recuperación ICE y la adaptación de capas.')
    } catch (error) {
      const room = roomRef.current
      roomRef.current = null
      await room?.disconnect()
      if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
      compositeTrackRef.current?.stop()
      compositeTrackRef.current = null
      screenStreamRef.current?.getTracks().forEach(track => track.stop())
      screenStreamRef.current = null
      guestVideosRef.current.forEach(video => { video.pause(); video.srcObject = null })
      guestVideosRef.current.clear()
      for (const track of tracksRef.current) {
        track.detach()
        track.stop()
      }
      tracksRef.current = []
      setPublishing(false)
      setCameraEnabled(false)
      setMicrophoneEnabled(false)
      setScreenSharing(false)
      setPublisherStatus('No conectado')
      setMessage(error instanceof Error ? error.message : 'No fue posible iniciar WebRTC.')
    } finally {
      setBusy(false)
    }
  }

  async function stopPublisher() {
    setBusy(true)
    try {
      const room = roomRef.current
      roomRef.current = null
      await room?.disconnect()
      if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
      compositeTrackRef.current?.stop()
      compositeTrackRef.current = null
      screenStreamRef.current?.getTracks().forEach(track => track.stop())
      screenStreamRef.current = null
      guestVideosRef.current.forEach(video => { video.pause(); video.srcObject = null })
      guestVideosRef.current.clear()
      for (const track of tracksRef.current) {
        track.detach()
        track.stop()
      }
      tracksRef.current = []
      setPublishing(false)
      setCameraEnabled(false)
      setMicrophoneEnabled(false)
      setScreenSharing(false)
      setPublisherStatus('Desconectado')
      setPublisherQuality('Sin medir')
      setMessage('Publicador desconectado. La sesión LIVE finalizará cuando el host cierre la sala.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleCamera() {
    const room = roomRef.current
    if (!room || !publishing || busy) return
    setBusy(true)
    try {
      const camera = tracksRef.current.find(track => track.kind === Track.Kind.Video)
      if (camera) camera.mediaStreamTrack.enabled = !cameraEnabled
      setCameraEnabled(value => !value)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No fue posible cambiar la cámara.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleMicrophone() {
    const room = roomRef.current
    if (!room || !publishing || busy) return
    setBusy(true)
    try {
      await room.localParticipant.setMicrophoneEnabled(!microphoneEnabled)
      setMicrophoneEnabled((value) => !value)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No fue posible cambiar el micrófono.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleScreenShare() {
    const room = roomRef.current
    if (!room || !publishing || busy) return
    setBusy(true)
    try {
      if (screenSharing) {
        screenStreamRef.current?.getTracks().forEach(track => track.stop())
        screenStreamRef.current = null
        screenVideoRef.current?.pause()
        screenVideoRef.current = null
        setScreenSharing(false)
      } else {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false })
        const video = document.createElement('video')
        video.autoplay = true
        video.muted = true
        video.playsInline = true
        video.srcObject = stream
        await video.play()
        screenStreamRef.current = stream
        screenVideoRef.current = video
        stream.getVideoTracks()[0]?.addEventListener('ended', () => {
          screenStreamRef.current = null
          screenVideoRef.current = null
          setScreenSharing(false)
        }, { once: true })
        setScreenSharing(true)
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No fue posible compartir la pantalla.')
    } finally {
      setBusy(false)
    }
  }

  async function provisionWhip(rotate = false) {
    if (busy) return
    setBusy(true)
    setMessage('')
    setWhip(null)
    try {
      const response = await fetch('/api/live/transport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId, mode: rotate ? 'obs-rotate' : 'obs' }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'No fue posible crear el ingreso WHIP.')
      setWhip({ url: data.url, streamKey: data.streamKey, ingressId: data.ingressId })
      setMessage(rotate ? 'Clave WHIP anterior invalidada. OBS debe reconectarse con la nueva clave.' : 'Ingreso OBS WHIP preparado. La clave se muestra solo al host autenticado y no se guarda en Supabase.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No fue posible preparar OBS WHIP.')
    } finally {
      setBusy(false)
    }
  }

  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopyStatus(`${label} copiado`)
    } catch {
      setCopyStatus('El navegador no permitió copiar; selecciona el campo manualmente.')
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[.16em] text-[var(--primary)]">Transporte de producción · LiveKit Edge</p>
          <h3 className="mt-1 text-lg font-black">Tres entradas, una sola sala LIVE</h3>
          <p className="mt-1 max-w-3xl text-xs leading-5 text-[var(--muted)]">El transporte se provisiona en el backend autenticado. Ninguna clave de API de LiveKit llega al navegador ni se guarda en Supabase.</p>
        </div>
        <span className="rounded-full bg-[var(--surface-secondary)] px-3 py-1.5 text-[10px] font-black text-[var(--muted)]">Control LiveKit desde backend</span>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
          <p className="text-xs font-black">App móvil · WebRTC / TWCC</p>
          <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Cliente web móvil/PWA para validar WebRTC, TWCC, simulcast y recuperación ICE al cambiar de Wi-Fi a datos móviles. El mismo endpoint entrega tokens al SDK móvil nativo.</p>
          <button type="button" disabled={busy || publishing} onClick={() => void startPublisher('mobile')} className="mt-3 w-full rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-black text-white disabled:opacity-50">Probar cliente móvil web</button>
        </article>

        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
          <p className="text-xs font-black">PC · WebRTC directo / Electron</p>
          <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Cliente web de escritorio conectado directamente a LiveKit Edge. El contrato de token también sirve para Electron; el binario Electron todavía no está incluido en este repositorio.</p>
          <button type="button" disabled={busy || publishing} onClick={() => void startPublisher('desktop')} className="mt-3 w-full rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-black text-white disabled:opacity-50">Probar cliente PC web</button>
        </article>

        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
          <p className="text-xs font-black">OBS externo · WHIP</p>
          <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Ingress WHIP con transcoding habilitado y capas simulcast para espectadores con redes diferentes.</p>
          <button type="button" disabled={busy} onClick={() => void provisionWhip()} className="mt-3 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-black disabled:opacity-50">Preparar OBS WHIP</button>
        </article>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-lg bg-[var(--surface-secondary)] px-3 py-2 font-bold">Estado: {publisherStatus}</span>
        <span className="rounded-lg bg-[var(--surface-secondary)] px-3 py-2 font-bold">Calidad de red: {publisherQuality}</span>
        {publishing && <>
          <button type="button" disabled={busy} aria-pressed={microphoneEnabled} onClick={() => void toggleMicrophone()} className="rounded-lg border border-[var(--border)] px-3 py-2 font-bold disabled:opacity-50">{microphoneEnabled ? 'Silenciar micrófono' : 'Activar micrófono'}</button>
          <button type="button" disabled={busy} aria-pressed={cameraEnabled} onClick={() => void toggleCamera()} className="rounded-lg border border-[var(--border)] px-3 py-2 font-bold disabled:opacity-50">{cameraEnabled ? 'Apagar cámara' : 'Activar cámara'}</button>
          <button type="button" disabled={busy} aria-pressed={screenSharing} onClick={() => void toggleScreenShare()} className="rounded-lg border border-[var(--border)] px-3 py-2 font-bold disabled:opacity-50">{screenSharing ? 'Dejar de compartir' : 'Compartir pantalla'}</button>
        </>}
        {publishing && <button type="button" disabled={busy} onClick={() => void stopPublisher()} className="rounded-lg bg-rose-600 px-3 py-2 font-black text-white disabled:opacity-50">Detener publicador</button>}
      </div>

      {publishing && <video ref={previewRef} muted autoPlay playsInline className="mt-4 aspect-video max-h-72 w-full rounded-xl bg-slate-950 object-contain" />}

      {whip && (
        <div className="mt-4 grid gap-3 rounded-xl border border-[var(--border)] p-4">
          <div>
            <p className="text-xs font-black">OBS · Servidor WHIP</p>
            <div className="mt-1 flex gap-2">
              <input aria-label="Servidor WHIP" readOnly value={whip.url} className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-2 text-xs font-mono" />
              <button type="button" onClick={() => void copyValue(whip.url, 'Servidor WHIP')} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-bold">Copiar</button>
            </div>
          </div>
          <div>
            <p className="text-xs font-black">Clave de emisión WHIP</p>
            <div className="mt-1 flex gap-2">
              <input aria-label="Clave WHIP" readOnly value={whip.streamKey} className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-3 py-2 text-xs font-mono" />
              <button type="button" onClick={() => void copyValue(whip.streamKey, 'Clave WHIP')} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-bold">Copiar</button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] leading-5 text-[var(--muted)]">En OBS selecciona WHIP como servicio, pega servidor y clave, y activa Dynamic Bitrate si tu versión lo admite para WHIP. No compartas esta clave.</p>
            <button type="button" disabled={busy} onClick={() => void provisionWhip(true)} className="shrink-0 rounded-lg border border-rose-500/30 px-3 py-2 text-[10px] font-black text-rose-700 disabled:opacity-50">Rotar clave WHIP</button>
          </div>
        </div>
      )}

      {(message || copyStatus) && <p role="status" className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-xs">{message || copyStatus}</p>}
    </section>
  )
}
