"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Radio, ShoppingBag, Video } from "lucide-react";
import { CrediLiveChat } from "@/components/live/CrediLiveChat";
import { LiveKitViewer } from "@/components/live/LiveKitViewer";
import { formatNumber } from "@/lib/utils/format";

type LiveRoom = {
  id: string;
  title: string;
  description: string;
  status: string;
  viewer_count: number;
  playback_url: string | null;
  stream_provider: "livekit" | "cloudflare_stream" | string;
};

type LiveProduct = {
  room_id: string;
  product_id: string;
  position: number;
  is_pinned: boolean;
  products:
    | { id: string; title: string; price: number; image_url: string | null }
    | Array<{ id: string; title: string; price: number; image_url: string | null }>
    | null;
};

function productOf(item: LiveProduct) {
  return Array.isArray(item.products) ? item.products[0] : item.products;
}

export default function LiveViewerPage() {
  const params = useParams<{ roomId: string }>();
  const roomId = params.roomId;
  const [room, setRoom] = useState<LiveRoom | null>(null);
  const [products, setProducts] = useState<LiveProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roomId)) {
        setError("El identificador de esta sala LIVE no es válido.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/live", { cache: "no-store" });
        if (response.status === 401) {
          window.location.assign("/login?next=" + encodeURIComponent("/live/" + roomId));
          return;
        }
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "No fue posible consultar Credi LIVE.");

        const found = (data.discovery ?? []).find((candidate: LiveRoom) => candidate.id === roomId);
        if (!found || found.status !== "live") {
          throw new Error("Esta transmisión ya no está activa o no está disponible para tu cuenta.");
        }
        if (active) setRoom(found);

        const productResponse = await fetch("/api/live/products?roomId=" + encodeURIComponent(roomId), {
          cache: "no-store",
        });
        if (productResponse.status === 401) {
          window.location.assign("/login?next=" + encodeURIComponent("/live/" + roomId));
          return;
        }
        if (productResponse.ok) {
          const productData = await productResponse.json().catch(() => ({}));
          if (active) setProducts(productData.products ?? []);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "No fue posible abrir la transmisión.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [roomId]);

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/live" className="inline-flex items-center gap-2 text-xs font-black text-[var(--primary)] hover:underline">
              <ArrowLeft className="size-4" /> Volver a Credi LIVE
            </Link>
            <p className="mt-4 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.16em] text-rose-600">
              <Radio className="size-4" /> Credi LIVE · Espectador
            </p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">{room?.title ?? "Transmisión Credi LIVE"}</h1>
            {room?.description && <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">{room.description}</p>}
          </div>
          {room && <span className="rounded-full bg-rose-500/10 px-3 py-2 text-xs font-black uppercase text-rose-600">EN VIVO · {room.viewer_count} espectadores</span>}
        </header>

        {loading && (
          <div role="status" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-sm text-[var(--muted)]">
            Cargando la transmisión y el escaparate…
          </div>
        )}
        {error && (
          <section role="alert" className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6">
            <p className="font-bold">{error}</p>
            <Link href="/live" className="mt-4 inline-flex rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-white">
              Volver a descubrir LIVE
            </Link>
          </section>
        )}

        {room && !loading && !error && (
          <div className="grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
            <div className="space-y-6">
              <section className="overflow-hidden rounded-[2rem] border border-[var(--border)] bg-slate-950 p-2 shadow-xl">
                {room.stream_provider === "livekit" ? (
                  <LiveKitViewer roomId={room.id} />
                ) : room.playback_url ? (
                  <video src={room.playback_url} controls playsInline className="aspect-video w-full rounded-2xl object-contain" />
                ) : (
                  <div className="grid aspect-video place-items-center p-8 text-center text-white">
                    <div>
                      <Video className="mx-auto size-10 text-cyan-300" />
                      <p className="mt-3 font-bold">La señal todavía no está disponible.</p>
                    </div>
                  </div>
                )}
              </section>

              <section className="rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="size-5 text-[var(--primary)]" />
                  <h2 className="text-lg font-black">Productos de este LIVE</h2>
                </div>
                {products.length ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {products.map((item) => {
                      const product = productOf(item);
                      if (!product) return null;
                      return (
                        <article key={item.product_id} className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-3">
                          {product.image_url ? (
                            <img src={product.image_url} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
                          ) : (
                            <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-[var(--surface-secondary)]">
                              <ShoppingBag className="size-5 text-[var(--muted)]" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{product.title}</p>
                            <p className="mt-1 text-xs text-[var(--muted)]">{formatNumber(product.price, "es-VE", 2)}</p>
                            {item.is_pinned && <span className="mt-1 inline-block text-[10px] font-black uppercase text-[var(--primary)]">Producto destacado</span>}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[var(--muted)]">El anfitrión todavía no ha añadido productos a esta transmisión.</p>
                )}
              </section>
            </div>
            <CrediLiveChat roomId={room.id} active={room.status === "live"} />
          </div>
        )}
      </div>
    </main>
  );
}
