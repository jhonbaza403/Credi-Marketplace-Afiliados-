"use client";

import { useCallback, useEffect, useState } from "react";

type LiveEvent = {
  id: string;
  eventId: string | null;
  operationId: string | null;
  domain: string;
  eventType: string;
  source: string;
  service: string | null;
  apiRoute: string | null;
  status: string;
  severity: string;
  outcome: string | null;
  journeyRef: string | null;
  correlationId: string | null;
  releaseSha: string | null;
  agentId: string | null;
  agentVersion: string | null;
  durationMs: number | null;
  occurredAt: string;
  receivedAt: string;
};

type DomainSummary = {
  domain: string;
  total: number;
  errors: number;
  warnings: number;
  critical: number;
  lastEventAt: string | null;
};

type Overview = {
  windowMinutes: number;
  generatedAt: string;
  lastEventAt: string | null;
  summary: {
    totalEvents: number;
    errors: number;
    warnings: number;
    critical: number;
    domains: number;
    services: number;
    agents: number;
    averageDurationMs: number | null;
    lastEventAt: string | null;
  };
  domains: DomainSummary[];
  latestEvents: LiveEvent[];
  criticalSignals: Array<{
    id: string;
    domain: string;
    eventType: string;
    source: string;
    service: string | null;
    severity: string;
    status: string;
    errorCode: string | null;
    occurredAt: string;
  }>;
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Sin actividad registrada";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Fecha no disponible" : date.toLocaleString("es-ES");
}

function readable(value: string | null | undefined) {
  return (value || "—").replaceAll("_", " ").replaceAll(".", " ").replaceAll("-", " ");
}

export default function IntelligenceLiveOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "pending">("loading");
  const [message, setMessage] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await fetch("/api/admin/intelligence/overview?window=60&limit=30", {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const payload = await response.json().catch(() => ({})) as {
        error?: string;
        message?: string;
        integrationPending?: boolean;
        data?: Overview;
      };

      if (response.status === 401 || response.status === 403) {
        setData(null);
        setStatus("error");
        setMessage(payload.message || "No tienes autorización para consultar estas métricas.");
        return;
      }

      if (!response.ok || !payload.data) {
        setData(null);
        setStatus(payload.integrationPending ? "pending" : "error");
        setMessage(
          payload.integrationPending
            ? "La migración de la vista operativa aún no está aplicada en este entorno."
            : "No se pudo consultar la actividad operativa. La vista no mostrará métricas estimadas."
        );
        return;
      }

      setData(payload.data);
      setStatus("ready");
      setMessage("");
      setUpdatedAt(new Date().toISOString());
    } catch {
      setStatus("error");
      setMessage("No se pudo conectar con el servicio de observabilidad.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  const metrics = data?.summary;
  const cards = [
    { label: "Eventos en la ventana", value: metrics?.totalEvents ?? "—" },
    { label: "Errores", value: metrics?.errors ?? "—" },
    { label: "Alertas críticas", value: metrics?.critical ?? "—" },
    { label: "Dominios con actividad", value: metrics?.domains ?? "—" },
    { label: "Servicios observados", value: metrics?.services ?? "—" },
    { label: "Agentes observados", value: metrics?.agents ?? "—" },
  ];

  return (
    <section className="mt-8 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Telemetría operativa</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight">Actividad global de CREDI</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
            Lectura de la línea temporal compartida de operaciones. Se actualiza cada 30 segundos y solo muestra registros persistidos.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {status === "ready" ? "Actualización automática activa" : status === "pending" ? "Integración pendiente" : status === "error" ? "No disponible" : "Consultando…"}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="rounded-xl border border-border px-3 py-2 text-xs font-bold transition hover:border-primary/50 disabled:opacity-50"
          >
            {refreshing ? "Actualizando…" : "Actualizar"}
          </button>
        </div>
      </div>

      {message ? (
        <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-6 text-muted-foreground">
          {message}
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <article key={card.label} className="rounded-2xl bg-muted/40 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{card.label}</p>
            <p className="mt-2 text-2xl font-black tabular-nums">{card.value}</p>
          </article>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <div>
          <h3 className="text-sm font-black">Actividad por dominio</h3>
          {data?.domains.length ? (
            <div className="mt-3 space-y-2">
              {data.domains.map((domain) => (
                <article key={domain.domain} className="rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-bold">{readable(domain.domain)}</p>
                    <p className="text-sm font-black tabular-nums">{domain.total}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                    <span>Errores: {domain.errors}</span>
                    <span>Advertencias: {domain.warnings}</span>
                    <span>Críticas: {domain.critical}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-3 rounded-xl bg-muted/30 p-4 text-sm text-muted-foreground">
              {status === "ready" ? "No hay eventos en la ventana seleccionada." : "Los dominios aparecerán cuando la fuente operativa esté conectada."}
            </p>
          )}
        </div>

        <div>
          <div className="mb-5">
            <h3 className="text-sm font-black">Señales críticas y errores</h3>
            {data?.criticalSignals.length ? (
              <div className="mt-3 space-y-2">
                {data.criticalSignals.slice(0, 5).map((signal) => (
                  <article key={signal.id} className="rounded-xl border border-red-500/25 bg-red-500/5 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-black">{readable(signal.eventType)}</p>
                      <span className="text-[10px] font-bold uppercase text-red-600">{readable(signal.severity || signal.status)}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {readable(signal.domain)} · {readable(signal.service || signal.source)}{signal.errorCode ? " · " + signal.errorCode : ""}
                    </p>
                    <p className="mt-1 text-[10px] text-muted-foreground">{formatDate(signal.occurredAt)}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                {status === "ready" ? "No se han registrado señales críticas en esta ventana." : "Las señales se mostrarán al conectar la fuente de eventos."}
              </p>
            )}
          </div>

          <h3 className="text-sm font-black">Últimos eventos registrados</h3>
          {data?.latestEvents.length ? (
            <div className="mt-3 space-y-2">
              {data.latestEvents.slice(0, 12).map((event) => (
                <article key={event.id} className="rounded-xl border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold">{readable(event.eventType)}</p>
                    <span className="rounded-full bg-muted px-2 py-1 text-[10px] font-bold uppercase">
                      {readable(event.severity)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {readable(event.domain)} · {readable(event.service || event.source)} · {readable(event.status)}
                  </p>
                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-muted-foreground">
                    <span>{formatDate(event.receivedAt)}</span>
                    <span>{event.durationMs == null ? "Duración N/D" : `${event.durationMs} ms`}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-3 rounded-xl bg-muted/30 p-4 text-sm text-muted-foreground">
              {status === "ready" ? "La línea temporal no contiene eventos en esta ventana." : "Los eventos aparecerán cuando la migración esté disponible y los productores emitan señales."}
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-border pt-4 text-[10px] text-muted-foreground">
        <span>Ventana consultada: {data ? `${data.windowMinutes} minutos` : "—"}</span>
        <span>Último evento: {formatDate(data?.lastEventAt)}</span>
        <span>Consulta realizada: {formatDate(updatedAt)}</span>
      </div>
    </section>
  );
}
