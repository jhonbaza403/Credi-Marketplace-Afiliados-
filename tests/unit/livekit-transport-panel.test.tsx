import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const liveKit = vi.hoisted(() => ({
  handlers: {} as Record<string, (...args: unknown[]) => void>,
  createLocalTracks: vi.fn(),
  room: {
    on: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    localParticipant: {
      identity: "credi-host-test",
      publishTrack: vi.fn(),
      setCameraEnabled: vi.fn().mockResolvedValue(undefined),
      setMicrophoneEnabled: vi.fn().mockResolvedValue(undefined),
      setScreenShareEnabled: vi.fn().mockResolvedValue(undefined),
    },
  },
}));

vi.mock("livekit-client", () => ({
  ConnectionQuality: {
    Excellent: "excellent",
    Good: "good",
    Poor: "poor",
    Lost: "lost",
    Unknown: "unknown",
  },
  RoomEvent: {
    ConnectionQualityChanged: "connectionQualityChanged",
    Reconnecting: "reconnecting",
    Reconnected: "reconnected",
    Disconnected: "disconnected",
    TrackSubscribed: "trackSubscribed",
    TrackUnsubscribed: "trackUnsubscribed",
  },
  Room: vi.fn(function RoomMock() { return liveKit.room; }),
  Track: {
    Kind: { Video: "video", Audio: "audio" },
    Source: { Camera: "camera", Microphone: "microphone" },
  },
  VideoPresets: {
    h180: {},
    h360: {},
    h720: { resolution: { width: 1280, height: 720 } },
  },
  createLocalTracks: liveKit.createLocalTracks,
}));

import { LiveKitTransportPanel } from "@/components/live/LiveKitTransportPanel";

describe("LiveKit transport connection-quality UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    liveKit.handlers = {};
    liveKit.room.on.mockImplementation((name: string, handler: (...args: unknown[]) => void) => {
      liveKit.handlers[name] = handler;
      return liveKit.room;
    });
    liveKit.room.connect.mockResolvedValue(undefined);
    liveKit.createLocalTracks.mockResolvedValue([]);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.stubGlobal("navigator", { mediaDevices: { getDisplayMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }], getVideoTracks: () => [{ addEventListener: vi.fn() }] }) } });
    Object.defineProperty(HTMLMediaElement.prototype, "srcObject", { configurable: true, get: () => null, set: () => undefined });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ serverUrl: "wss://example.livekit.cloud", token: "test-token" }),
    }));
  });

  it("renders weak/lost network and reconnecting states from actual LiveKit SDK events", async () => {
    render(<LiveKitTransportPanel roomId="11111111-1111-4111-8111-111111111111" />);

    fireEvent.click(screen.getByRole("button", { name: "Probar cliente móvil web" }));
    await waitFor(() => expect(screen.getByText(/Estado: Móvil WebRTC · publicando/)).toBeInTheDocument());

    act(() => liveKit.handlers.connectionQualityChanged("poor", { identity: "credi-host-test" }));
    expect(screen.getByText(/Red débil · adaptando la calidad/)).toBeInTheDocument();
    expect(screen.getByText(/Calidad de red: Débil/)).toBeInTheDocument();

    act(() => liveKit.handlers.connectionQualityChanged("lost", { identity: "credi-host-test" }));
    expect(screen.getByText(/Conexión perdida · intentando recuperar/)).toBeInTheDocument();
    expect(screen.getByText(/Calidad de red: Perdida/)).toBeInTheDocument();

    act(() => liveKit.handlers.reconnecting());
    expect(screen.getByText(/Recuperando conexión e ICE/)).toBeInTheDocument();

    act(() => liveKit.handlers.reconnected());
    expect(screen.getByText(/Conexión WebRTC recuperada/)).toBeInTheDocument();
  });

  it("ignores quality events emitted by another participant", async () => {
    render(<LiveKitTransportPanel roomId="11111111-1111-4111-8111-111111111111" />);

    fireEvent.click(screen.getByRole("button", { name: "Probar cliente móvil web" }));
    await waitFor(() => expect(liveKit.room.connect).toHaveBeenCalled());

    liveKit.handlers.connectionQualityChanged("poor", { identity: "another-participant" });

    expect(screen.getByText(/Estado: Móvil WebRTC · publicando/)).toBeInTheDocument();
    expect(screen.getByText(/Calidad de red: Sin medir/)).toBeInTheDocument();
  });
  it("exposes working camera, microphone and screen-share controls while publishing", async () => {
    render(<LiveKitTransportPanel roomId="11111111-1111-4111-8111-111111111111" />);

    fireEvent.click(screen.getByRole("button", { name: "Probar cliente móvil web" }));
    await waitFor(() => expect(screen.getByText(/Estado: Móvil WebRTC · publicando/)).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Silenciar micrófono" }));
    await waitFor(() => expect(liveKit.room.localParticipant.setMicrophoneEnabled).toHaveBeenCalledWith(false));

    fireEvent.click(screen.getByRole("button", { name: "Apagar cámara" }));
    expect(screen.getByRole("button", { name: "Activar cámara" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Compartir pantalla" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Dejar de compartir" })).toBeInTheDocument());

    expect(screen.getByRole("button", { name: "Activar micrófono" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Activar cámara" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dejar de compartir" })).toBeInTheDocument();
  });


  it("publishes one canvas-composited video track instead of separate source videos", async () => {
    const outputTrack = { stop: vi.fn() };
    const cameraTrack = {
      kind: "video",
      attach: vi.fn((element: HTMLVideoElement) => element),
      detach: vi.fn(),
      stop: vi.fn(),
      mediaStreamTrack: { enabled: true },
    };
    const audioTrack = {
      kind: "audio",
      attach: vi.fn(),
      detach: vi.fn(),
      stop: vi.fn(),
    };
    liveKit.createLocalTracks.mockResolvedValue([cameraTrack, audioTrack]);
    const context = {
      fillStyle: "",
      font: "",
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn(() => ({ width: 80 })),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    Object.defineProperty(HTMLCanvasElement.prototype, "captureStream", { configurable: true, value: vi.fn(() => ({ getVideoTracks: () => [outputTrack] })) });

    render(<LiveKitTransportPanel roomId="11111111-1111-4111-8111-111111111111" />);
    fireEvent.click(screen.getByRole("button", { name: "Probar cliente móvil web" }));

    await waitFor(() => expect(liveKit.room.localParticipant.publishTrack).toHaveBeenCalled());
    expect(liveKit.room.localParticipant.publishTrack).toHaveBeenCalledWith(
      outputTrack,
      expect.objectContaining({ source: "camera", simulcast: true }),
    );
    expect(context.fillRect).toHaveBeenCalled();
    expect(liveKit.room.localParticipant.publishTrack).toHaveBeenCalledWith(
      audioTrack,
      expect.objectContaining({ source: "microphone" }),
    );
  });

});
