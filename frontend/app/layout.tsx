
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Instrument_Sans } from "next/font/google";
import { Suspense } from "react";
import AppShell from "./components/app-shell";
import { AuthProvider } from "./contexts/auth-context";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "LeehCRM",
    template: "%s | LeehCRM",
  },
  description: "Gestão comercial e relacionamento com clientes.",
};

async function CookieAwareAppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const modoInicial =
    cookieStore.get("crm_sidebar")?.value === "recolhida" ? "recolhida" : "travada";

  return <AppShell modoInicial={modoInicial}>{children}</AppShell>;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${instrumentSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("tema");if(t)document.documentElement.dataset.theme=t}catch(e){}',
          }}
        />
      </head>
      <body className="min-h-full">
        <AuthProvider>
          <Suspense
            fallback={
              <main className="app-background flex min-h-screen items-center justify-center text-fg">
                <p role="status">Carregando aplicativo...</p>
              </main>
            }
          >
            <CookieAwareAppShell>{children}</CookieAwareAppShell>
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
