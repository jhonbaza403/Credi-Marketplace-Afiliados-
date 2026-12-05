import Link from "next/link";
import IntelligenceLiveOverview from "@/components/admin/IntelligenceLiveOverview";

type Domain = {
  id: string;
  name: string;
  category: string;
  capabilities: string[];
  owner: string;
  contractStatus: string;
  evidenceStatus: string;
  enabled: boolean;
};

const workspaces = [
  { href: "/intelligence", title: "Inteligencia empresarial", description: "Indicadores comerciales y calidad de datos del negocio." },
  { href: "/analytics", title: "Analytics predictivo", description: "Tendencias descriptivas y pronósticos con calidad declarada." },
  { href: "/admin/quality", title: "Operaciones y calidad", description: "Casos, incidencias técnicas y supervisión operativa." },
  { href: "/admin", title: "Administración", description: "Gestión administrativa y áreas de la plataforma." },
];

const autonomy = [
  { level: "0", name: "Observar", state: "Disponible como objetivo", detail: "Consultar inventarios y evidencias sin modificar sistemas." },
  { level: "1", name: "Recomendar", state: "Disponible como objetivo", detail: "Generar diagnósticos y propuestas sin ejecutarlas." },
  { level: "2", name: "Preparar", state: "Pendiente de implementación", detail: "Preparar cambios para revisión y aprobación." },
  { level: "3", name: "Ejecutar con aprobación", state: "Desactivado", detail: "Ejecutar acciones privilegiadas solo con autorización explícita." },
  { level: "4", name: "Automatización acotada", state: "Desactivado", detail: "Automatizar acciones reversibles bajo políticas, límites y auditoría." },
];

function label(value: string) {
  return value.replaceAll("-", " ").replaceAll("_", " ");
}

export default function IntelligenceControlCenter({ domains }: { domains: Domain[] }) {
  const categories = [...new Set(domains.map((domain) => domain.category))].sort();

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8">
      <header className="overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm">
        <div className="grid gap-8 bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 px-6 py-9 text-white sm:px-10 lg:grid-cols-[1.4fr_.6fr] lg:items-end">
          <div>
            <p className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[.2em] text-blue-100">
              CREDI · Global Ecosystem
            </p>
            <h1 className="mt-5 max-w-4xl text-3xl font-black tracking-tight sm:text-5xl">
              Intelligence Control Center
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-blue-100 sm:text-base">
              Un centro de control para comprender, relacionar y coordinar los dominios de CREDI.
              El catálogo es extensible: estos dominios son el punto de partida, no el límite del ecosistema.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-100">Estado de esta base</p>
            <p className="mt-2 text-2xl font-black">Arquitectura registrada</p>
            <p className="mt-2 text-sm leading-6 text-blue-100">
              La interfaz presenta el catálogo y un panel operativo de solo lectura. Su actividad depende de la migración de la timeline y de que cada dominio conecte sus productores; no se declara que todo el ecosistema esté conectado.
            </p>
          </div>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-3 sm:p-7">
          <div className="rounded-2xl bg-muted/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Dominios registrados</p>
            <p className="mt-2 text-3xl font-black">{domains.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">Catálogo extensible</p>
          </div>
          <div className="rounded-2xl bg-muted/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Dimensiones trazables</p>
            <p className="mt-2 text-3xl font-black">3</p>
            <p className="mt-1 text-xs text-muted-foreground">Código · Datos y seguridad · Recorridos</p>
          </div>
          <div className="rounded-2xl bg-muted/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Autonomía privilegiada</p>
            <p className="mt-2 text-3xl font-black">Desactivada</p>
            <p className="mt-1 text-xs text-muted-foreground">Requiere políticas y aprobaciones explícitas</p>
          </div>
        </div>
      </header>

      <IntelligenceLiveOverview />

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Mapa del ecosistema</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight">Dominios y capacidades</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              Cada dominio conserva su responsabilidad. El Control Center los relaciona mediante contratos,
              dependencias, eventos y evidencias verificables.
            </p>
          </div>
          <span className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground">
            {categories.length} categorías
          </span>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {domains.map((domain) => (
            <article key={domain.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">{label(domain.category)}</p>
                  <h3 className="mt-2 text-lg font-black">{domain.name}</h3>
                </div>
                <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold text-muted-foreground">
                  {domain.enabled ? "Conectado al centro" : "Pendiente de conexión al centro"}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {domain.capabilities.map((capability) => (
                  <span key={capability} className="rounded-lg border border-border px-2 py-1 text-[10px] font-medium text-muted-foreground">
                    {label(capability)}
                  </span>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-border pt-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Contrato</p>
                  <p className="mt-1 text-xs font-bold">{label(domain.contractStatus)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Evidencia</p>
                  <p className="mt-1 text-xs font-bold">{label(domain.evidenceStatus)}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Operación conectada</p>
        <h2 className="mt-2 text-2xl font-black tracking-tight">Espacios de trabajo</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {workspaces.map((workspace) => (
            <Link key={workspace.href} href={workspace.href} className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary/50 hover:shadow-md">
              <h3 className="font-black group-hover:text-primary">{workspace.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{workspace.description}</p>
              <span className="mt-5 inline-flex text-xs font-bold text-primary">Abrir espacio <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-3xl border border-border bg-card p-5 sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Gobierno de autonomía</p>
        <h2 className="mt-2 text-2xl font-black tracking-tight">De la observación a la ejecución autorizada</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Los niveles describen la arquitectura objetivo. No implican que los agentes o automatizaciones estén activos.
        </p>
        <div className="mt-5 grid gap-3 lg:grid-cols-5">
          {autonomy.map((item) => (
            <div key={item.level} className="rounded-2xl bg-muted/40 p-4">
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary/10 text-sm font-black text-primary">{item.level}</span>
              <h3 className="mt-3 text-sm font-black">{item.name}</h3>
              <p className="mt-2 text-[11px] font-bold text-muted-foreground">{item.state}</p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <aside className="mt-8 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
        <h2 className="font-black">Protección de operaciones críticas</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Pagos, reembolsos, movimientos de wallet, acceso a datos sensibles, cambios de permisos,
          migraciones y despliegues productivos no se ejecutan desde esta vista. Cada operación requerirá
          permisos específicos, precondiciones, aprobación, idempotencia y auditoría.
        </p>
      </aside>
    </main>
  );
}
