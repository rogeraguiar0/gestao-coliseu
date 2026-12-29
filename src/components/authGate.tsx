import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { LogOut } from "lucide-react";

import { supabase } from "../lib/supabase";
import { CAMPO } from "../styles/classes";
import Alert from "./ui/alert";
import Button from "./ui/button";
import FormField from "./ui/formField";
import Leao from "./ui/leao";
import type { AuthGateProps, BotaoSairProps, MolduraProps } from "../types/auth";


// "local" encerra só este navegador: o usuário é compartilhado pela academia
async function sair() {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) window.alert(`Não foi possível sair: ${error.message}`);
}

export function BotaoSair({ className }: BotaoSairProps) {
  return (
    <button type="button" onClick={sair}
      className={className ?? "flex w-fit items-center gap-3 py-2 text-sm font-semibold text-coliseu-muted transition-colors hover:text-coliseu-text"}>
      <LogOut className="size-5" />
      Sair
    </button>
  );
}

function Moldura({ children }: MolduraProps) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.2fr_1fr]">
      <div className="relative hidden overflow-hidden bg-coliseu-red-dark lg:block">
        <Leao className="surgir absolute left-1/2 top-1/2 w-[115%] -translate-1/2 mix-blend-multiply" />
      </div>

      <div className="flex items-center justify-center bg-coliseu-deep p-6">
        <div className="surgir w-full max-w-sm">
          <Leao className="mb-6 w-20 lg:hidden" />
          {children}
        </div>
      </div>
    </main>
  );
}

function Entrar() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });
    // deu certo: o AuthGate troca a tela sozinho
    if (!error) return;
    setEnviando(false);
    setErro(
      error.code === "invalid_credentials"
        ? "E-mail ou senha incorretos."
        : error.code === "email_not_confirmed"
          ? "Este e-mail ainda não foi confirmado no Supabase."
          : error.status === 429
            ? "Muitas tentativas. Aguarde alguns minutos."
            : `Não foi possível entrar: ${error.message}`
    );
  }

  return (
    <Moldura>
      <h1 className="letreiro text-7xl uppercase text-coliseu-text">Coliseu</h1>
      <p className="mt-2 text-coliseu-muted">Entre para abrir a gestão da academia.</p>

      <form onSubmit={entrar} className="mt-6 space-y-4">
        <FormField label="E-mail">
          <input type="email" name="email" required autoFocus autoComplete="username"
            value={email} className={CAMPO}
            onChange={(e) => setEmail(e.target.value)} />
        </FormField>
        <FormField label="Senha">
          <input type="password" name="password" required autoComplete="current-password"
            value={senha} className={CAMPO}
            onChange={(e) => setSenha(e.target.value)} />
        </FormField>

        <Alert message={erro} />

        <Button disabled={enviando} className="w-full">
          {enviando ? "Entrando..." : "Entrar"}
        </Button>
      </form>
    </Moldura>
  );
}

export default function AuthGate({ children }: AuthGateProps) {
  // undefined = ainda lendo a sessão salva no navegador
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    // o primeiro evento já traz a sessão salva (ou null)
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => {
      setSessao(nova);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (sessao === undefined) return null;
  if (sessao === null) return <Entrar />;
  return <>{children}</>;
}