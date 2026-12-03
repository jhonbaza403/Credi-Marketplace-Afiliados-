import LivePage from "../page";

/**
 * Canonical creator workspace route.
 * Reuses the existing authenticated LIVE workspace, room lifecycle,
 * LiveKit publisher, OBS WHIP ingress, chat and product controls.
 */
export default function LiveStudioPage() {
  return <LivePage />;
}
