"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useAuth } from "../contexts/auth-context";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const minimumPasswordLength = 8;

function mensagemFalha(error: unknown) {
  if (
    error instanceof Error &&
    error.message.toLocaleLowerCase().includes("E-mail ou senha inválidos")
  ) {
    return "E-mail ou senha inválidos";
  }

  if (error instanceof TypeError) {
    return "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
  }

  return "E-mail ou senha inválidos.";
}

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login, sessionError, retrySession } = useAuth();
  const emailInput = useRef<HTMLInputElement>(null);
  const senhaInput = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [emailInvalido, setEmailInvalido] = useState(false);
  const [senhaInvalida, setSenhaInvalida] = useState(false);
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, router, user]);

  useEffect(() => {
    if (!loading && !user) {
      emailInput.current?.focus();
    }
  }, [loading, user]);

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setEmailInvalido(false);
    setSenhaInvalida(false);

    const emailNormalizado = email.trim();
    if (!emailPattern.test(emailNormalizado)) {
      setEmailInvalido(true);
      setErro("E-mail inválido.");
      emailInput.current?.focus();
      return;
    }

    if (senha.length < minimumPasswordLength) {
      setSenhaInvalida(true);
      setErro(
        `E-mail ou senha inválidos`,
      );
      senhaInput.current?.focus();
      return;
    }

    setSubmetendo(true);
    try {
      await login(emailNormalizado, senha);
      router.replace("/");
    } catch (error) {
      const credenciaisInvalidas =
        error instanceof Error &&
        error.message.toLocaleLowerCase().includes("E-mail ou senha inválidos");

      setErro(mensagemFalha(error));
      if (credenciaisInvalidas) {
        setEmailInvalido(true);
        setSenhaInvalida(true);
        setSenha("");
        senhaInput.current?.focus();
      }
    } finally {
      setSubmetendo(false);
    }
  }

  if ((loading && !submetendo) || user) {
    return (
      <main className="leehLoginPage">
        <div className="leehLoginBackground" aria-hidden="true">
          <i className="leehLoginShapeOne" />
          <i className="leehLoginShapeTwo" />
          <i className="leehLoginShapeThree" />
          <i className="leehLoginShapeFour" />
          <i className="leehLoginShapeFive" />
          <i className="leehLoginShapeSix" />
        </div>
        <div className="leehLoginLoadingState" role="status">
          <span className="leehLoginSpinner" aria-hidden="true" />
          <span>{user ? "Redirecionando..." : "Verificando sessão..."}</span>
        </div>
      </main>
    );
  }

  return (
    <main className="leehLoginPage">
      <div className="leehLoginBackground" aria-hidden="true">
        <i className="leehLoginShapeOne" />
        <i className="leehLoginShapeTwo" />
        <i className="leehLoginShapeThree" />
        <i className="leehLoginShapeFour" />
        <i className="leehLoginShapeFive" />
        <i className="leehLoginShapeSix" />
      </div>

      <div className="leehLoginContent">
        <div className="leehLoginBrand">
          <Image
            src="/login-logo.png"
            alt="Leeh Rodrigues Ateliê"
            width={800}
            height={163}
            preload
            className="leehLoginBrandImage logo-light"
          />
          <Image
            src="/logo-atelie-claro.png"
            alt="Leeh Rodrigues Ateliê"
            width={800}
            height={163}
            className="leehLoginBrandImage logo-dark"
          />
                  <span className="leehLoginProductName">Gestão de Negócio</span>
        </div>

        <section className="leehLoginCard" aria-labelledby="login-title">
          <h1 id="login-title" className="leehLoginTitle">
            Entrar na sua conta
          </h1>
          <p className="leehLoginSubtitle">
            Acesse seu CRM e acompanhe seus clientes, serviços e agendamentos.
          </p>

          <form onSubmit={enviarFormulario} noValidate aria-busy={submetendo}>
            <div className="leehLoginField">
              <label htmlFor="email">E-mail</label>
              <input
                ref={emailInput}
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="nome@empresa.com.br"
                required
                value={email}
                aria-invalid={emailInvalido}
                className="leehLoginInput"
                disabled={submetendo}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setEmailInvalido(false);
                }}
              />
            </div>

            <div className="leehLoginField">
              <label htmlFor="senha">Senha</label>
              <div className="leehLoginInputWrap">
                <input
                  ref={senhaInput}
                  id="senha"
                  name="senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  required
                  minLength={minimumPasswordLength}
                  value={senha}
                  aria-invalid={senhaInvalida}
                  className="leehLoginInput leehLoginInputWithToggle"
                  disabled={submetendo}
                  onChange={(event) => {
                    setSenha(event.target.value);
                    setSenhaInvalida(false);
                  }}
                />
                <button
                  className="leehLoginToggle"
                  type="button"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={mostrarSenha}
                  disabled={submetendo}
                  onClick={() => setMostrarSenha((visivel) => !visivel)}
                >
                  {mostrarSenha ? "Ocultar" : "Mostrar"}
                </button>
              </div>
            </div>

            <p className="leehLoginMessage" role="alert" aria-live="polite">
              {sessionError
                ? "Não foi possível validar sua sessão. Verifique sua conexão e tente novamente."
                : erro}
            </p>

            {sessionError && (
              <button
                className="leehLoginButton"
                type="button"
                onClick={() => void retrySession()}
              >
                Tentar novamente
              </button>
            )}

            <button
              className="leehLoginButton leehLoginPrimaryButton"
              type="submit"
              disabled={submetendo}
            >
              {submetendo && (
                <span className="leehLoginSpinner" aria-hidden="true" />
              )}
              {submetendo ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </section>

        <p className="leehLoginSupport">
          Esqueceu sua senha? Entre em contato com o administrador.
        </p>
      </div>
    </main>
  );
}
