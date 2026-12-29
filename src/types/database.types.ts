export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      aluno_modalidades: {
        Row: {
          aluno_id: string
          modalidade_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          modalidade_id: string
        }
        Update: {
          aluno_id?: string
          modalidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aluno_modalidades_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aluno_modalidades_modalidade_id_fkey"
            columns: ["modalidade_id"]
            isOneToOne: false
            referencedRelation: "modalidades"
            referencedColumns: ["id"]
          },
        ]
      }
      alunos: {
        Row: {
          apelido: string | null
          ativo: boolean
          cpf: string
          criado_em: string
          data_nascimento: string
          forma_pagamento: string | null
          id: string
          inadimplente: boolean
          nome: string
          observacao: string | null
          plano_antigo: string | null
          plano_id: string | null
          responsavel_nome: string | null
          telefone: string | null
        }
        ComputedFields: never
        Insert: {
          apelido?: string | null
          ativo?: boolean
          cpf: string
          criado_em?: string
          data_nascimento: string
          forma_pagamento?: string | null
          id?: string
          inadimplente?: boolean
          nome: string
          observacao?: string | null
          plano_antigo?: string | null
          plano_id?: string | null
          responsavel_nome?: string | null
          telefone?: string | null
        }
        Update: {
          apelido?: string | null
          ativo?: boolean
          cpf?: string
          criado_em?: string
          data_nascimento?: string
          forma_pagamento?: string | null
          id?: string
          inadimplente?: boolean
          nome?: string
          observacao?: string | null
          plano_antigo?: string | null
          plano_id?: string | null
          responsavel_nome?: string | null
          telefone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alunos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      anexos: {
        Row: {
          caminho: string
          criado_em: string
          id: string
          nome: string
          ocorrencia_id: string
          tamanho: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          caminho: string
          criado_em?: string
          id?: string
          nome: string
          ocorrencia_id: string
          tamanho: number
          tipo: string
        }
        Update: {
          caminho?: string
          criado_em?: string
          id?: string
          nome?: string
          ocorrencia_id?: string
          tamanho?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "anexos_ocorrencia_id_fkey"
            columns: ["ocorrencia_id"]
            isOneToOne: false
            referencedRelation: "ocorrencias"
            referencedColumns: ["id"]
          },
        ]
      }
      aulas: {
        Row: {
          ativo: boolean
          criado_em: string
          dia_semana: number
          horario: string
          id: string
          modalidade_id: string
          professor_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          dia_semana: number
          horario: string
          id?: string
          modalidade_id: string
          professor_id?: string | null
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          dia_semana?: number
          horario?: string
          id?: string
          modalidade_id?: string
          professor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aulas_modalidade_id_fkey"
            columns: ["modalidade_id"]
            isOneToOne: false
            referencedRelation: "modalidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aulas_professor_da_modalidade"
            columns: ["professor_id", "modalidade_id"]
            isOneToOne: false
            referencedRelation: "professor_modalidades"
            referencedColumns: ["professor_id", "modalidade_id"]
          },
          {
            foreignKeyName: "aulas_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "professores"
            referencedColumns: ["id"]
          },
        ]
      }
      despesas: {
        Row: {
          categoria: string
          competencia: string
          criado_em: string
          criado_por: string | null
          data: string
          data_pagamento: string | null
          descricao: string
          fixa_id: string | null
          id: string
          observacao: string | null
          pago: boolean
          tipo: string
          validada: boolean
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          competencia: string
          criado_em?: string
          criado_por?: string | null
          data: string
          data_pagamento?: string | null
          descricao: string
          fixa_id?: string | null
          id?: string
          observacao?: string | null
          pago?: boolean
          tipo: string
          validada?: boolean
          valor: number
        }
        Update: {
          categoria?: string
          competencia?: string
          criado_em?: string
          criado_por?: string | null
          data?: string
          data_pagamento?: string | null
          descricao?: string
          fixa_id?: string | null
          id?: string
          observacao?: string | null
          pago?: boolean
          tipo?: string
          validada?: boolean
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "despesas_fixa_id_fkey"
            columns: ["fixa_id"]
            isOneToOne: false
            referencedRelation: "despesas_fixas"
            referencedColumns: ["id"]
          },
        ]
      }
      despesas_fixas: {
        Row: {
          ativa: boolean
          categoria: string
          criado_em: string
          descricao: string
          dia_vencimento: number
          fim: string | null
          id: string
          inicio: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          categoria: string
          criado_em?: string
          descricao: string
          dia_vencimento: number
          fim?: string | null
          id?: string
          inicio: string
          valor: number
        }
        Update: {
          ativa?: boolean
          categoria?: string
          criado_em?: string
          descricao?: string
          dia_vencimento?: number
          fim?: string | null
          id?: string
          inicio?: string
          valor?: number
        }
        Relationships: []
      }
      escala_semanal: {
        Row: {
          aula_id: string
          cancelada: boolean
          criado_em: string
          data: string
          horario: string
          id: string
          modalidade_id: string
          professor_id: string | null
        }
        ComputedFields: never
        Insert: {
          aula_id: string
          cancelada?: boolean
          criado_em?: string
          data: string
          horario: string
          id?: string
          modalidade_id: string
          professor_id?: string | null
        }
        Update: {
          aula_id?: string
          cancelada?: boolean
          criado_em?: string
          data?: string
          horario?: string
          id?: string
          modalidade_id?: string
          professor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "escala_semanal_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "aulas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escala_semanal_modalidade_id_fkey"
            columns: ["modalidade_id"]
            isOneToOne: false
            referencedRelation: "modalidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escala_semanal_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "professores"
            referencedColumns: ["id"]
          },
        ]
      }
      evento_participantes: {
        Row: {
          aluno_id: string | null
          convidado_contato: string | null
          convidado_nome: string | null
          criado_em: string
          data_pagamento: string | null
          evento_id: string
          forma_pagamento: string | null
          id: string
          observacao: string | null
          pago: boolean
          professor_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          convidado_contato?: string | null
          convidado_nome?: string | null
          criado_em?: string
          data_pagamento?: string | null
          evento_id: string
          forma_pagamento?: string | null
          id?: string
          observacao?: string | null
          pago?: boolean
          professor_id?: string | null
          valor?: number
        }
        Update: {
          aluno_id?: string | null
          convidado_contato?: string | null
          convidado_nome?: string | null
          criado_em?: string
          data_pagamento?: string | null
          evento_id?: string
          forma_pagamento?: string | null
          id?: string
          observacao?: string | null
          pago?: boolean
          professor_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "evento_participantes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_participantes_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_participantes_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "professores"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          criado_em: string
          data: string
          descricao: string | null
          id: string
          lugar: string | null
          titulo: string
          valor_padrao: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data: string
          descricao?: string | null
          id?: string
          lugar?: string | null
          titulo: string
          valor_padrao?: number
        }
        Update: {
          criado_em?: string
          data?: string
          descricao?: string | null
          id?: string
          lugar?: string | null
          titulo?: string
          valor_padrao?: number
        }
        Relationships: []
      }
      modalidades: {
        Row: {
          ativo: boolean
          criado_em: string
          grupo: string
          id: string
          nome: string
          valor_referencia: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          grupo?: string
          id?: string
          nome: string
          valor_referencia?: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          grupo?: string
          id?: string
          nome?: string
          valor_referencia?: number
        }
        Relationships: []
      }
      ocorrencias: {
        Row: {
          conferida_em: string | null
          criado_em: string
          data: string
          descricao: string
          id: string
        }
        ComputedFields: never
        Insert: {
          conferida_em?: string | null
          criado_em?: string
          data: string
          descricao: string
          id?: string
        }
        Update: {
          conferida_em?: string | null
          criado_em?: string
          data?: string
          descricao?: string
          id?: string
        }
        Relationships: []
      }
      pagamento_modalidades: {
        Row: {
          modalidade_id: string
          pagamento_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          modalidade_id: string
          pagamento_id: string
          valor: number
        }
        Update: {
          modalidade_id?: string
          pagamento_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamento_modalidades_modalidade_id_fkey"
            columns: ["modalidade_id"]
            isOneToOne: false
            referencedRelation: "modalidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamento_modalidades_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          aluno_id: string
          criado_em: string
          data_pagamento: string
          estornado_em: string | null
          estorno_motivo: string | null
          forma_pagamento: string
          id: string
          meses: number
          observacao: string | null
          parcelas: number
          periodo_fim: string
          periodo_inicio: string
          plano_id: string
          plano_nome: string
          total_periodo: number
          valor: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          criado_em?: string
          data_pagamento: string
          estornado_em?: string | null
          estorno_motivo?: string | null
          forma_pagamento: string
          id?: string
          meses: number
          observacao?: string | null
          parcelas?: number
          periodo_fim: string
          periodo_inicio: string
          plano_id: string
          plano_nome: string
          total_periodo: number
          valor: number
        }
        Update: {
          aluno_id?: string
          criado_em?: string
          data_pagamento?: string
          estornado_em?: string | null
          estorno_motivo?: string | null
          forma_pagamento?: string
          id?: string
          meses?: number
          observacao?: string | null
          parcelas?: number
          periodo_fim?: string
          periodo_inicio?: string
          plano_id?: string
          plano_nome?: string
          total_periodo?: number
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          criado_em: string
          papel: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          papel: string
          user_id: string
        }
        Update: {
          criado_em?: string
          papel?: string
          user_id?: string
        }
        Relationships: []
      }
      planos: {
        Row: {
          ativo: boolean
          criado_em: string
          duracao_meses: number
          id: string
          inclui_funcional: boolean
          mensal_credito: number | null
          nivel: string | null
          nome: string
          parceiro: string | null
          qtd_artes: number | null
          valor_a_vista: number
          valor_credito: number
          vezes_semana: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          duracao_meses: number
          id?: string
          inclui_funcional?: boolean
          mensal_credito?: never
          nivel?: string | null
          nome: string
          parceiro?: string | null
          qtd_artes?: number | null
          valor_a_vista: number
          valor_credito: number
          vezes_semana?: number | null
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          duracao_meses?: number
          id?: string
          inclui_funcional?: boolean
          mensal_credito?: never
          nivel?: string | null
          nome?: string
          parceiro?: string | null
          qtd_artes?: number | null
          valor_a_vista?: number
          valor_credito?: number
          vezes_semana?: number | null
        }
        Relationships: []
      }
      produtos: {
        Row: {
          ativo: boolean
          criado_em: string
          estoque: number
          id: string
          nome: string
          preco: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          estoque?: number
          id?: string
          nome: string
          preco: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          estoque?: number
          id?: string
          nome?: string
          preco?: number
        }
        Relationships: []
      }
      professor_modalidades: {
        Row: {
          modalidade_id: string
          professor_id: string
        }
        ComputedFields: never
        Insert: {
          modalidade_id: string
          professor_id: string
        }
        Update: {
          modalidade_id?: string
          professor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "professor_modalidades_modalidade_id_fkey"
            columns: ["modalidade_id"]
            isOneToOne: false
            referencedRelation: "modalidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professor_modalidades_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "professores"
            referencedColumns: ["id"]
          },
        ]
      }
      professores: {
        Row: {
          apelido: string | null
          ativo: boolean
          criado_em: string
          escala: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          apelido?: string | null
          ativo?: boolean
          criado_em?: string
          escala?: string | null
          id?: string
          nome: string
        }
        Update: {
          apelido?: string | null
          ativo?: boolean
          criado_em?: string
          escala?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      repasses_parcerias: {
        Row: {
          atualizado_em: string
          competencia: string
          criado_em: string
          criado_por: string | null
          id: string
          observacao: string | null
          plataforma: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          competencia: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          observacao?: string | null
          plataforma: string
          valor: number
        }
        Update: {
          atualizado_em?: string
          competencia?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          observacao?: string | null
          plataforma?: string
          valor?: number
        }
        Relationships: []
      }
      venda_itens: {
        Row: {
          id: string
          preco_unitario: number
          produto_id: string
          produto_nome: string
          quantidade: number
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          preco_unitario: number
          produto_id: string
          produto_nome: string
          quantidade: number
          venda_id: string
        }
        Update: {
          id?: string
          preco_unitario?: number
          produto_id?: string
          produto_nome?: string
          quantidade?: number
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venda_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venda_itens_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas: {
        Row: {
          aluno_id: string | null
          comprador: string | null
          criado_em: string
          data: string
          estornado_em: string | null
          estorno_motivo: string | null
          forma_pagamento: string
          id: string
          observacao: string | null
          professor_id: string | null
          total: number
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          comprador?: string | null
          criado_em?: string
          data: string
          estornado_em?: string | null
          estorno_motivo?: string | null
          forma_pagamento: string
          id?: string
          observacao?: string | null
          professor_id?: string | null
          total: number
        }
        Update: {
          aluno_id?: string | null
          comprador?: string | null
          criado_em?: string
          data?: string
          estornado_em?: string | null
          estorno_motivo?: string | null
          forma_pagamento?: string
          id?: string
          observacao?: string | null
          professor_id?: string | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "professores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      periodos: {
        Row: {
          aluno_id: string | null
          atrasado: number | null
          falta: number | null
          fim: string | null
          inicio: string | null
          mensal: number | null
          meses: number | null
          pago: number | null
          plano_id: string | null
          plano_nome: string | null
          total: number | null
          vigente: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      adicionar_participantes: {
        Args: {
          p_alunos?: string[]
          p_evento_id: string
          p_professores?: string[]
        }
        Returns: number
      }
      buscar_alunos: { Args: { p_busca?: string }; Returns: Json }
      buscar_pessoas: {
        Args: { p_busca?: string; p_tipo?: string }
        Returns: Json
      }
      chave_texto: { Args: { p_texto: string }; Returns: string }
      conferir_ocorrencia: {
        Args: { p_conferida: boolean; p_id: string }
        Returns: string
      }
      cpf_valido: { Args: { p_cpf: string }; Returns: boolean }
      definir_aluno_ativo: {
        Args: { p_ativo: boolean; p_id: string }
        Returns: undefined
      }
      definir_pagamento_despesa: {
        Args: { p_data_pagamento?: string; p_id: string; p_pago: boolean }
        Returns: undefined
      }
      detalhe_evento: { Args: { p_id: string }; Returns: Json }
      eh_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      estornar_pagamento: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      estornar_venda: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      excluir_anexo: { Args: { p_id: string }; Returns: string }
      excluir_despesa: { Args: { p_id: string }; Returns: undefined }
      excluir_despesa_fixa: { Args: { p_id: string }; Returns: undefined }
      excluir_evento: { Args: { p_id: string }; Returns: undefined }
      excluir_ocorrencia: { Args: { p_id: string }; Returns: undefined }
      excluir_plano: { Args: { p_id: string }; Returns: string }
      excluir_produto: { Args: { p_id: string }; Returns: undefined }
      excluir_professor: { Args: { p_id: string }; Returns: string }
      excluir_repasse: { Args: { p_id: string }; Returns: undefined }
      exigir_admin: { Args: Record<PropertyKey, never>; Returns: undefined }
      gerar_despesas_fixas: { Args: { p_mes: string }; Returns: undefined }
      gerar_semana: { Args: { p_segunda: string }; Returns: number }
      importar_alunos: { Args: { p_linhas: Json }; Returns: Json }
      limitar_financeiro: { Args: { j: Json }; Returns: Json }
      listar_produtos: { Args: Record<PropertyKey, never>; Returns: Json }
      mes_atual: { Args: Record<PropertyKey, never>; Returns: string }
      meu_papel: { Args: Record<PropertyKey, never>; Returns: string }
      painel_alunos: {
        Args: { p_busca?: string; p_filtro?: string; p_pagina?: number }
        Returns: Json
      }
      painel_despesas: { Args: { p_mes?: string }; Returns: Json }
      painel_eventos: { Args: { p_pagina?: number }; Returns: Json }
      painel_extras: { Args: Record<PropertyKey, never>; Returns: Json }
      painel_gestao: { Args: { p_modalidade?: string }; Returns: Json }
      painel_pagamentos: {
        Args: { p_busca?: string; p_pagina?: number; p_visao?: string }
        Returns: Json
      }
      painel_parcerias: { Args: { p_mes?: string }; Returns: Json }
      painel_resultado: { Args: { p_mes?: string }; Returns: Json }
      painel_vendas: { Args: { p_pagina?: number }; Returns: Json }
      registrar_anexo: {
        Args: { p_caminho: string; p_nome: string; p_ocorrencia_id: string }
        Returns: string
      }
      registrar_pagamento: {
        Args: {
          p_a_vista?: boolean
          p_aluno_id: string
          p_data_pagamento: string
          p_forma: string
          p_observacao?: string
          p_parcelas?: number
          p_periodo_inicio: string
          p_total?: number
          p_valor: number
        }
        Returns: string
      }
      registrar_venda: {
        Args: {
          p_aluno_id?: string
          p_comprador?: string
          p_data?: string
          p_forma: string
          p_itens: Json
          p_observacao?: string
          p_professor_id?: string
        }
        Returns: string
      }
      remover_participante: { Args: { p_id: string }; Returns: undefined }
      salvar_aluno: {
        Args: {
          p_apelido?: string
          p_cpf: string
          p_data_nascimento: string
          p_forma_pagamento: string
          p_id?: string
          p_inadimplente: boolean
          p_modalidades: string[]
          p_nome: string
          p_observacao?: string
          p_plano_id: string
          p_responsavel_nome?: string
          p_telefone?: string
        }
        Returns: string
      }
      salvar_despesa: {
        Args: {
          p_categoria: string
          p_data: string
          p_data_pagamento?: string
          p_descricao: string
          p_id?: string
          p_observacao?: string
          p_pago?: boolean
          p_valor: number
        }
        Returns: string
      }
      salvar_despesa_fixa: {
        Args: {
          p_ativa?: boolean
          p_categoria: string
          p_descricao: string
          p_dia: number
          p_fim?: string
          p_id?: string
          p_inicio?: string
          p_valor: number
        }
        Returns: string
      }
      salvar_evento: {
        Args: {
          p_data: string
          p_descricao?: string
          p_id?: string
          p_local?: string
          p_titulo: string
          p_valor_padrao?: number
        }
        Returns: string
      }
      salvar_ocorrencia: {
        Args: { p_data: string; p_descricao: string; p_id?: string }
        Returns: string
      }
      salvar_participante: {
        Args: {
          p_aluno_id?: string
          p_convidado_contato?: string
          p_convidado_nome?: string
          p_data_pagamento?: string
          p_evento_id: string
          p_forma?: string
          p_id?: string
          p_observacao?: string
          p_pago?: boolean
          p_professor_id?: string
          p_valor?: number
        }
        Returns: string
      }
      salvar_plano: {
        Args: {
          p_ativo: boolean
          p_duracao_meses: number
          p_id?: string
          p_inclui_funcional: boolean
          p_nivel?: string
          p_nome: string
          p_parceiro?: string
          p_qtd_artes?: number
          p_valor_a_vista: number
          p_valor_credito: number
          p_vezes_semana?: number
        }
        Returns: string
      }
      salvar_produto: {
        Args: {
          p_ativo?: boolean
          p_estoque?: number
          p_id?: string
          p_nome: string
          p_preco: number
        }
        Returns: string
      }
      salvar_professor: {
        Args: {
          p_apelido?: string
          p_ativo: boolean
          p_escala: string
          p_id?: string
          p_modalidades: string[]
          p_nome: string
        }
        Returns: string
      }
      salvar_professores: {
        Args: { p_mudancas: Json; p_segunda?: string }
        Returns: undefined
      }
      salvar_repasse: {
        Args: {
          p_mes: string
          p_observacao?: string
          p_plataforma: string
          p_valor: number
        }
        Returns: string
      }
      validar_despesa: {
        Args: { p_id: string; p_observacao?: string; p_valor: number }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
