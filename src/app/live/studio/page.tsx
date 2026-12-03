import LivePage from "../page";

/**
 * Dedicated creator workspace URL.
 * The underlying page owns the authenticated room lifecycle, LiveKit publisher,
 * OBS WHIP ingress, Credi chat and product controls.
 */
export default function LiveStudioPage() {
  return (
    <div aria-label="Credi LIVE Studio" data-testid="credi-live-studio">
      <LivePage />
    </div>
  );
}
