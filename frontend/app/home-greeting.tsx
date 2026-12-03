"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "./contexts/auth-context";

type Periodo = "madrugada" | "manha" | "tarde" | "noite";

const saudacoesVariaveis: Record<Exclude<Periodo, "manha">, string[]> = {
  madrugada: [
    "Boa madrugada! Um passo de cada vez — pronto para continuar?",
    "A madrugada está tranquila. Vamos organizar o próximo passo?",
    "Mesmo na madrugada, suas oportunidades estão ao seu alcance.",
  ],
  tarde: [
    "Boa tarde! Vamos avançar com suas prioridades?",
    "Uma ótima tarde para acompanhar suas oportunidades. Vamos começar?",
    "Boa tarde! Pronto para dar sequência aos seus resultados?",
  ],
  noite: [
    "Boa noite! Vamos fechar o dia acompanhando suas oportunidades?",
    "Boa noite! Que tal revisar os próximos passos?",
    "Boa noite! Pronto para continuar de onde parou?",
  ],
};

function obterPeriodo(hora: number): Periodo {
  if (hora < 5) {
    return "madrugada";
  }
  if (hora < 12) {
    return "manha";
  }
  if (hora < 18) {
    return "tarde";
  }
  return "noite";
}

export default function HomeGreeting() {
  const { user } = useAuth();
  const [mensagem, setMensagem] = useState<{
    nome: string;
    periodo: Periodo;
    texto: string;
  } | null>(null);
  const ultimaSelecao = useRef<{ nome: string; periodo: Periodo } | null>(
    null,
  );

  useEffect(() => {
    if (!user) {
      return;
    }

    const atualizarSaudacao = () => {
      const periodo = obterPeriodo(new Date().getHours());
      if (
        ultimaSelecao.current?.nome === user.nome &&
        ultimaSelecao.current.periodo === periodo
      ) {
        return;
      }

      let texto: string;
      if (periodo === "manha") {
        texto = `Olá, ${user.nome}! Muito bom dia! Pronto para iniciar os trabalhos?`;
      } else {
        const opcoes = saudacoesVariaveis[periodo];
        const frase = opcoes[Math.floor(Math.random() * opcoes.length)];
        texto = `Olá, ${user.nome}! ${frase}`;
      }

      ultimaSelecao.current = { nome: user.nome, periodo };
      setMensagem({ nome: user.nome, periodo, texto });
    };

    const inicializacao = window.setTimeout(atualizarSaudacao, 0);
    const intervalo = window.setInterval(atualizarSaudacao, 60_000);

    return () => {
      window.clearTimeout(inicializacao);
      window.clearInterval(intervalo);
    };
  }, [user]);

  const saudacao =
    mensagem && mensagem.nome === user?.nome
      ? mensagem.texto
      : "Bem-vindo ao ST.PGN";

  return <>{saudacao}</>;
}
