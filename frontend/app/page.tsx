
import HomeGreeting from "./home-greeting";

export const instant = false;

export default function HomePage() {
  return (
    <main className="min-h-full space-y-8">
      <section className="glass-card relative overflow-hidden p-8 sm:p-12">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-rose/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-brand-sage/15 blur-3xl" />

        <div className="relative z-10 max-w-2xl">
          <span className="mb-5 inline-flex items-center rounded-full border border-mauve/25 bg-mauve-bg px-3 py-1 text-xs font-medium tracking-wide text-mauve">
            ST.PGN - Softwere do Torugo para gestão de negócios.
            Powered by HCMsys.
          </span>

          <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            <HomeGreeting />
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-fg-muted sm:text-lg">
            Sua plataforma de gestão comercial e relacionamento com clientes.
            Organize suas oportunidades, acompanhe negociações e tenha mais
            controle sobre seus resultados.
          </p>

          <p className="mt-6 text-sm text-fg-subtle">
            Utilize o menu lateral para acessar as funcionalidades do sistema.
          </p>
        </div>
      </section>
    </main>
  );
}
