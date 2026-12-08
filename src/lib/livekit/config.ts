export type LiveKitEnvironment = {
  LIVEKIT_URL?: string;
  LIVEKIT_API_KEY?: string;
  LIVEKIT_API_SECRET?: string;
  NODE_ENV?: string;
};

export function hasValidLiveKitConfiguration(environment: LiveKitEnvironment): boolean {
  const rawUrl = environment.LIVEKIT_URL?.trim();
  const apiKey = environment.LIVEKIT_API_KEY?.trim();
  const apiSecret = environment.LIVEKIT_API_SECRET?.trim();

  if (!rawUrl || !apiKey || !apiSecret) return false;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (!["wss:", "ws:", "https:", "http:"].includes(parsed.protocol)) return false;
  if (environment.NODE_ENV === "production" && ["ws:", "http:"].includes(parsed.protocol)) return false;
  if (parsed.username || parsed.password) return false;

  return true;
}
