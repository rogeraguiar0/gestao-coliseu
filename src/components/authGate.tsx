import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client
import { LogOut } from "lucide-react";

const CAMPO =
  "mt-1 w-full border border-neutral-300 bg-white px-3 py-2 text-sm normal-case outline-none focus:border-black";
const BOTAO =
  "bg-black px-4 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50";

// "local" encerra só este navegador: o usuário é compartilhado pela academia
async function sair() {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) window.alert(`Não foi possível sair: ${error.message}`);
}

export function BotaoSair({ className }: { className?: string }) {
  return (
    <button type="button" onClick={sair}
      className={className ?? "w-fit text-neutral-500 hover:text-red-600 transition-colors flex items-center gap-2"}>
      <LogOut />
      Sair
    </button>
  );
}

function Moldura({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6 text-black">
      <div className="w-full max-w-sm border-t-2 border-red-600 pt-6">{children}</div>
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
      <h1 className="text-xl font-semibold">Gestão da academia</h1>
      <p className="mt-1 text-sm text-neutral-500">Acesso restrito.</p>

      <form onSubmit={entrar} className="mt-6 space-y-4">
        <label className="block text-xs font-medium uppercase">
          E-mail
          <input type="email" name="email" required autoFocus autoComplete="username"
            value={email} className={CAMPO}
            onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-xs font-medium uppercase">
          Senha
          <input type="password" name="password" required autoComplete="current-password"
            value={senha} className={CAMPO}
            onChange={(e) => setSenha(e.target.value)} />
        </label>

        {erro && (
          <p role="alert" className="border-l-2 border-red-600 pl-3 text-sm text-red-600">
            {erro}
          </p>
        )}

        <button disabled={enviando} className={`w-full ${BOTAO}`}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </Moldura>
  );
}

export default function AuthGate({ children }: { children: ReactNode }) {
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