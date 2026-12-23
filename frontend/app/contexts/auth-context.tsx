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

type SessionRefreshResult =
  | { status: "authenticated"; user: AuthUser }
  | { status: "unauthenticated" }
  | { status: "error" };

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  sessionError: boolean;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<SessionRefreshResult>;
  retrySession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

class AuthResponseError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AuthResponseError";
  }
}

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
      return new AuthResponseError(
        `${corpo.erro} (HTTP ${resposta.status})`,
        resposta.status,
      );
    }
  } catch {
    return new AuthResponseError(mensagemPadrao, resposta.status);
  }

  return new AuthResponseError(mensagemPadrao, resposta.status);
}

async function obterUsuario(resposta: Response): Promise<AuthUser> {
  if (!resposta.ok) {
    throw await erroDaResposta(resposta);
  }

  const corpo: unknown = await resposta.json();
  if (!isAuthUser(corpo)) {
    throw new AuthResponseError("Resposta inválida ao validar a sessão", 500);
  }

  return corpo;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(false);

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setSessionError(false);
  }, []);

  const refreshUser = useCallback(async (): Promise<SessionRefreshResult> => {
    setLoading(true);
    setSessionError(false);

    const tokenSalvo = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!tokenSalvo) {
      setToken(null);
      setUser(null);
      setLoading(false);
      return { status: "unauthenticated" };
    }

    try {
      const resposta = await apiFetch("/auth/me", { cache: "no-store" });
      const usuario = await obterUsuario(resposta);
      setToken(tokenSalvo);
      setUser(usuario);
      return { status: "authenticated", user: usuario };
    } catch (error) {
      if (error instanceof AuthResponseError && error.status === 401) {
        logout();
        return { status: "unauthenticated" };
      }

      setToken(tokenSalvo);
      setUser(null);
      setSessionError(true);
      return { status: "error" };
    } finally {
      setLoading(false);
    }
  }, [logout]);

  const retrySession = useCallback(async () => {
    await refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => logout();

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);

    void Promise.resolve().then(refreshUser);

    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [logout, refreshUser]);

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

      const resultado = await refreshUser();
      if (resultado.status !== "authenticated") {
        if (resultado.status === "error") {
          return;
        }
        logout();
        throw new Error("Sessão não autenticada");
      }
    } finally {
      setLoading(false);
    }
  }, [logout, refreshUser]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      sessionError,
      login,
      logout,
      refreshUser,
      retrySession,
    }),
    [user, token, loading, sessionError, login, logout, refreshUser, retrySession],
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
