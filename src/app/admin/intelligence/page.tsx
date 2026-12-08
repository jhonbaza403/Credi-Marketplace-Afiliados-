import type { Metadata } from "next";
import registry from "../../../../config/credi-intelligence-domains.json";
import IntelligenceControlCenter from "@/components/admin/IntelligenceControlCenter";
import { requireAdmin } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "CREDI Intelligence Control Center",
  description: "Centro de control global del ecosistema CREDI.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function IntelligenceControlCenterPage() {
  await requireAdmin();
  return <IntelligenceControlCenter domains={registry.domains} />;
}
