import LivePage from "../page";
import { LiveStudioModules } from "@/components/live/LiveStudioModules";

/**
 * Creator workspace. The authenticated transport/session lifecycle remains
 * shared with /live; persistent Studio controls are rendered alongside it.
 */
export default function LiveStudioPage() {
  return (
    <div aria-label="Credi LIVE Studio" data-testid="credi-live-studio" className="space-y-8">
      <LivePage />
      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <LiveStudioModules />
      </div>
    </div>
  );
}
