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
          ativo: boolean
          cpf: string
          criado_em: string
          data_nascimento: string
          forma_pagamento: string
          id: string
          inadimplente: boolean
          nome: string
          plano_antigo: string | null
          plano_id: string | null
        }
        Insert: {
          ativo?: boolean
          cpf: string
          criado_em?: string
          data_nascimento: string
          forma_pagamento: string
          id?: string
          inadimplente?: boolean
          nome: string
          plano_antigo?: string | null
          plano_id?: string | null
        }
        Update: {
          ativo?: boolean
          cpf?: string
          criado_em?: string
          data_nascimento?: string
          forma_pagamento?: string
          id?: string
          inadimplente?: boolean
          nome?: string
          plano_antigo?: string | null
          plano_id?: string | null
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
      modalidades: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          nome: string
        }
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      planos: {
        Row: {
          ativo: boolean
          criado_em: string
          duracao_meses: number
          id: string
          mensal_credito: number | null
          nome: string
          qtd_modalidades: number | null
          valor_a_vista: number
          valor_credito: number
        }
        Insert: {
          ativo?: boolean
          criado_em?: string
          duracao_meses: number
          id?: string
          mensal_credito?: number | null
          nome: string
          qtd_modalidades?: number | null
          valor_a_vista: number
          valor_credito: number
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          duracao_meses?: number
          id?: string
          mensal_credito?: number | null
          nome?: string
          qtd_modalidades?: number | null
          valor_a_vista?: number
          valor_credito?: number
        }
        Relationships: []
      }
      professor_modalidades: {
        Row: {
          modalidade_id: string
          professor_id: string
        }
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
          ativo: boolean
          criado_em: string
          escala: string | null
          id: string
          nome: string
        }
        Insert: {
          ativo?: boolean
          criado_em?: string
          escala?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          escala?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      definir_aluno_ativo: {
        Args: { p_ativo: boolean; p_id: string }
        Returns: undefined
      }
      excluir_plano: { Args: { p_id: string }; Returns: string }
      excluir_professor: { Args: { p_id: string }; Returns: string }
      gerar_semana: { Args: { p_segunda: string }; Returns: number }
      painel_alunos: {
        Args: { p_busca?: string; p_filtro?: string; p_pagina?: number }
        Returns: Json
      }
      painel_gestao: { Args: never; Returns: Json }
      salvar_aluno: {
        Args: {
          p_cpf: string
          p_data_nascimento: string
          p_forma_pagamento: string
          p_id?: string
          p_inadimplente: boolean
          p_modalidades: string[]
          p_nome: string
          p_plano_id: string
        }
        Returns: string
      }
      salvar_plano: {
        Args: {
          p_ativo: boolean
          p_duracao_meses: number
          p_id?: string
          p_nome: string
          p_qtd_modalidades: number
          p_valor_a_vista: number
          p_valor_credito: number
        }
        Returns: string
      }
      salvar_professor: {
        Args: {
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
