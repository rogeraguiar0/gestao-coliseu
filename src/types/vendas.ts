import type { ReactNode } from "react";
import type { PessoaBusca } from "./pessoas";

export type Produto = {
  id: string;
  nome: string;
  preco: number;
  ativo: boolean;
  vendidos: number;
  estoque: number;
};

export type ItemVenda = {
  nome: string;
  quantidade: number;
  preco_unitario: number;
};

export type Venda = {
  id: string;
  data: string;
  comprador: string | null;
  aluno: boolean;
  professor: boolean;
  forma: string;
  total: number;
  observacao: string | null;
  estornada: boolean;
  estorno_motivo: string | null;
  itens: ItemVenda[];
};

export type Historico = {
  resumo: {
    vendido_mes: number;
    vendas_mes: number;
  };
  total: number;
  por_pagina: number;
  vendas: Venda[];
};

export type Vista = "nova" | "historico" | "produtos";

export type FormProduto = {
  id?: string;
  nome: string;
  preco: string;
  estoque: string;
  ativo: boolean;
};

export type EtiquetaProps = {
  children: ReactNode;
  tipo?: "neutro" | "sucesso" | "alerta" | "erro";
};

export type SeletorPessoaProps = {
  tipo: "aluno" | "professor";
  escolhido: PessoaBusca | null;
  aoEscolher: (pessoa: PessoaBusca | null) => void;
};

export type NovaVendaProps = {
  produtos: Produto[];
  aoVender: () => void;
};

export type HistoricoVendasProps = {
  versao: number;
  aoMudar: () => void;
};

export type ListaProdutosProps = {
  produtos: Produto[];
  aoMudar: () => void;
};
