import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase"; // ajuste para o caminho do seu client

export type Papel = "admin" | "gestao";

// guarda a resposta enquanto a sessão não muda (login/logout limpam)
let guardado: Promise<Papel> | null = null;
supabase.auth.onAuthStateChange(() => {
  guardado = null;
});

function buscarPapel(): Promise<Papel> {
  if (!guardado) {
    guardado = Promise.resolve(supabase.rpc("meu_papel")).then(({ data, error }) => {
      // na dúvida, o menor acesso
      if (error) {
        guardado = null;
        return "gestao" as Papel;
      }
      return (data === "admin" ? "admin" : "gestao") as Papel;
    });
  }
  return guardado;
}

/** null enquanto carrega. O banco é quem barra; isto só escolhe a tela. */
export function usePapel(): Papel | null {
  const [papel, setPapel] = useState<Papel | null>(null);

  useEffect(() => {
    let ignorar = false;
    buscarPapel().then((p) => {
      if (!ignorar) setPapel(p);
    });
    return () => {
      ignorar = true;
    };
  }, []);

  return papel;
}