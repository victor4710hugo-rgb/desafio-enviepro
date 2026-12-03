import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import "./login.css";

const instrumentSans = Instrument_Sans({
  variable: "--font-login",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { absolute: "Entrar | LeehCRM" },
};

export default function LoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className={instrumentSans.variable}>{children}</div>;
}
