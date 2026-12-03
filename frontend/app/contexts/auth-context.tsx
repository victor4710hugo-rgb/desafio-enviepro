"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiFetch, AUTH_UNAUTHORIZED_EVENT } from "../lib/api";

const TOKEN_STORAGE_KEY = "enviepro_token";

export type AuthUser = {
  id: number;
  nome: string;
  papel: "admin" | "vendedor";
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function isAuthUser(value: unknown): value is AuthUser {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    value.id > 0 &&
    "nome" in value &&
    typeof value.nome === "string" &&
    value.nome.trim().length > 0 &&
    "papel" in value &&
    (value.papel === "admin" || value.papel === "vendedor")
  );
}

function isLoginResponse(value: unknown): value is { token: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "token" in value &&
    typeof value.token === "string" &&
    value.token.length > 0
  );
}

async function erroDaResposta(resposta: Response): Promise<Error> {
  const mensagemPadrao = `Falha na autenticação (HTTP ${resposta.status})`;

  try {
    const corpo: unknown = await resposta.json();
    if (
      typeof corpo === "object" &&
      corpo !== null &&
      "erro" in corpo &&
      typeof corpo.erro === "string"
    ) {
      return new Error(`${corpo.erro} (HTTP ${resposta.status})`);
    }
  } catch {
    return new Error(mensagemPadrao);
  }

  return new Error(mensagemPadrao);
}

async function obterUsuario(resposta: Response): Promise<AuthUser> {
  if (!resposta.ok) {
    throw await erroDaResposta(resposta);
  }

  const corpo: unknown = await resposta.json();
  if (!isAuthUser(corpo)) {
    throw new Error("Resposta inválida ao validar a sessão");
  }

  return corpo;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const handleUnauthorized = () => logout();

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);

    async function restaurarSessao() {
      const tokenSalvo = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
      if (!tokenSalvo) {
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }

      try {
        const resposta = await apiFetch("/auth/me", { cache: "no-store" });
        const usuario = await obterUsuario(resposta);

        if (!cancelled) {
          setToken(tokenSalvo);
          setUser(usuario);
        }
      } catch (error) {
        if (!cancelled) {
          if (error instanceof Error && error.message.includes("(HTTP 401)")) {
            logout();
          } else {
            setToken(tokenSalvo);
            setUser(null);
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void restaurarSessao();

    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [logout]);

  const login = useCallback(async (email: string, senha: string) => {
    setLoading(true);

    try {
      const respostaLogin = await apiFetch(
        "/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, senha }),
        },
        { includeAuth: false },
      );

      if (!respostaLogin.ok) {
        throw await erroDaResposta(respostaLogin);
      }

      const corpo: unknown = await respostaLogin.json();
      if (!isLoginResponse(corpo)) {
        throw new Error("Resposta inválida ao realizar login");
      }

      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, corpo.token);

      try {
        const respostaUsuario = await apiFetch("/auth/me", {
          cache: "no-store",
        });
        const usuario = await obterUsuario(respostaUsuario);
        setToken(corpo.token);
        setUser(usuario);
      } catch (error) {
        logout();
        throw error;
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  const value = useMemo(
    () => ({ user, token, loading, login, logout }),
    [user, token, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return context;
}
