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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      anamnese_modelos: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
          unidade_id: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anamnese_modelos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      anamnese_perguntas: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          modelo_id: string | null
          ordem: number
          texto: string
          tipo: string
          unidade_id: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          modelo_id?: string | null
          ordem?: number
          texto: string
          tipo?: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          modelo_id?: string | null
          ordem?: number
          texto?: string
          tipo?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anamnese_perguntas_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "anamnese_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anamnese_perguntas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      anamnese_respostas: {
        Row: {
          created_at: string
          id: string
          paciente_id: string
          pergunta_id: string
          resposta: string
          unidade_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          paciente_id: string
          pergunta_id: string
          resposta?: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          paciente_id?: string
          pergunta_id?: string
          resposta?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anamnese_respostas_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anamnese_respostas_pergunta_id_fkey"
            columns: ["pergunta_id"]
            isOneToOne: false
            referencedRelation: "anamnese_perguntas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anamnese_respostas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      especialidades: {
        Row: {
          cor: string
          created_at: string
          id: string
          nome: string
          unidade_id: string
          updated_at: string
        }
        Insert: {
          cor?: string
          created_at?: string
          id?: string
          nome: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          cor?: string
          created_at?: string
          id?: string
          nome?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "especialidades_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      especialistas: {
        Row: {
          ativo: boolean
          contato: string | null
          created_at: string
          dias_semana: number[]
          duracao_min: number
          especialidade_id: string | null
          especialidade_ids: string[]
          hora_fim: string
          hora_inicio: string
          id: string
          nome: string
          sala_id: string | null
          unidade_id: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          contato?: string | null
          created_at?: string
          dias_semana?: number[]
          duracao_min?: number
          especialidade_id?: string | null
          especialidade_ids?: string[]
          hora_fim?: string
          hora_inicio?: string
          id?: string
          nome: string
          sala_id?: string | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          contato?: string | null
          created_at?: string
          dias_semana?: number[]
          duracao_min?: number
          especialidade_id?: string | null
          especialidade_ids?: string[]
          hora_fim?: string
          hora_inicio?: string
          id?: string
          nome?: string
          sala_id?: string | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "especialistas_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "especialistas_sala_id_fkey"
            columns: ["sala_id"]
            isOneToOne: false
            referencedRelation: "salas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "especialistas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_contas: {
        Row: {
          ativo: boolean
          contato: string | null
          created_at: string
          documento: string | null
          id: string
          nome: string
          observacoes: string | null
          tipo: string
          unidade_id: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          contato?: string | null
          created_at?: string
          documento?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          tipo?: string
          unidade_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          contato?: string | null
          created_at?: string
          documento?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          tipo?: string
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_contas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lancamentos: {
        Row: {
          categoria: string | null
          conta_id: string | null
          created_at: string
          criado_por: string | null
          descricao: string
          especialista_id: string | null
          forma_pagamento: string | null
          id: string
          observacoes: string | null
          paciente_id: string | null
          pago_em: string | null
          status: string
          tipo: string
          unidade_id: string
          updated_at: string
          valor: number
          vencimento: string
        }
        Insert: {
          categoria?: string | null
          conta_id?: string | null
          created_at?: string
          criado_por?: string | null
          descricao: string
          especialista_id?: string | null
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          paciente_id?: string | null
          pago_em?: string | null
          status?: string
          tipo?: string
          unidade_id: string
          updated_at?: string
          valor?: number
          vencimento?: string
        }
        Update: {
          categoria?: string | null
          conta_id?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string
          especialista_id?: string | null
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          paciente_id?: string | null
          pago_em?: string | null
          status?: string
          tipo?: string
          unidade_id?: string
          updated_at?: string
          valor?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_especialista_id_fkey"
            columns: ["especialista_id"]
            isOneToOne: false
            referencedRelation: "especialistas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      fontes: {
        Row: {
          aba: string
          created_at: string
          id: string
          nome: string
          unidade_id: string | null
          url: string
          user_id: string
        }
        Insert: {
          aba?: string
          created_at?: string
          id?: string
          nome: string
          unidade_id?: string | null
          url: string
          user_id: string
        }
        Update: {
          aba?: string
          created_at?: string
          id?: string
          nome?: string
          unidade_id?: string | null
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fontes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      google_agendas: {
        Row: {
          calendar_id: string
          created_at: string
          id: string
          nome: string
          unidade_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          calendar_id: string
          created_at?: string
          id?: string
          nome: string
          unidade_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          calendar_id?: string
          created_at?: string
          id?: string
          nome?: string
          unidade_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_agendas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_progresso: {
        Row: {
          concluido_em: string | null
          etapa: number
          iniciado_em: string | null
          manual_visto: boolean
          pulado_em: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          concluido_em?: string | null
          etapa?: number
          iniciado_em?: string | null
          manual_visto?: boolean
          pulado_em?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          concluido_em?: string | null
          etapa?: number
          iniciado_em?: string | null
          manual_visto?: boolean
          pulado_em?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      paciente_arquivos: {
        Row: {
          caminho: string
          created_at: string
          criado_por: string | null
          id: string
          nome: string
          paciente_id: string
          tamanho: number | null
          tipo: string | null
          unidade_id: string
        }
        Insert: {
          caminho: string
          created_at?: string
          criado_por?: string | null
          id?: string
          nome: string
          paciente_id: string
          tamanho?: number | null
          tipo?: string | null
          unidade_id: string
        }
        Update: {
          caminho?: string
          created_at?: string
          criado_por?: string | null
          id?: string
          nome?: string
          paciente_id?: string
          tamanho?: number | null
          tipo?: string | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "paciente_arquivos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paciente_arquivos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      paciente_modelos: {
        Row: {
          created_at: string
          id: string
          modelo_id: string
          paciente_id: string
          unidade_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          modelo_id: string
          paciente_id: string
          unidade_id: string
        }
        Update: {
          created_at?: string
          id?: string
          modelo_id?: string
          paciente_id?: string
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "paciente_modelos_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "anamnese_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paciente_modelos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paciente_modelos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      pacientes: {
        Row: {
          created_at: string
          data_nascimento: string | null
          email: string | null
          id: string
          idade: string | null
          nome: string
          observacoes: string | null
          plano_pagamento: string | null
          sessoes_contratadas: number
          telefone: string | null
          unidade_id: string
          updated_at: string
          valor_plano: number | null
        }
        Insert: {
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          id?: string
          idade?: string | null
          nome: string
          observacoes?: string | null
          plano_pagamento?: string | null
          sessoes_contratadas?: number
          telefone?: string | null
          unidade_id: string
          updated_at?: string
          valor_plano?: number | null
        }
        Update: {
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          id?: string
          idade?: string | null
          nome?: string
          observacoes?: string | null
          plano_pagamento?: string | null
          sessoes_contratadas?: number
          telefone?: string | null
          unidade_id?: string
          updated_at?: string
          valor_plano?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pacientes_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          created_at: string
          email: string | null
          nome: string | null
          unidade_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          nome?: string | null
          unidade_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          nome?: string | null
          unidade_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfis_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          ativo: boolean
          comissao_pct: number
          created_at: string
          id: string
          nome: string
          unidade_id: string
          updated_at: string
          valor: number
        }
        Insert: {
          ativo?: boolean
          comissao_pct?: number
          created_at?: string
          id?: string
          nome: string
          unidade_id: string
          updated_at?: string
          valor?: number
        }
        Update: {
          ativo?: boolean
          comissao_pct?: number
          created_at?: string
          id?: string
          nome?: string
          unidade_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "produtos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      relatorios_sessao: {
        Row: {
          created_at: string
          criado_por: string | null
          data: string
          especialista_id: string | null
          id: string
          paciente_id: string
          texto: string
          unidade_id: string
          updated_at: string
          visita_id: string | null
        }
        Insert: {
          created_at?: string
          criado_por?: string | null
          data?: string
          especialista_id?: string | null
          id?: string
          paciente_id: string
          texto: string
          unidade_id: string
          updated_at?: string
          visita_id?: string | null
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data?: string
          especialista_id?: string | null
          id?: string
          paciente_id?: string
          texto?: string
          unidade_id?: string
          updated_at?: string
          visita_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "relatorios_sessao_especialista_id_fkey"
            columns: ["especialista_id"]
            isOneToOne: false
            referencedRelation: "especialistas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relatorios_sessao_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relatorios_sessao_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relatorios_sessao_visita_id_fkey"
            columns: ["visita_id"]
            isOneToOne: false
            referencedRelation: "visitas"
            referencedColumns: ["id"]
          },
        ]
      }
      salas: {
        Row: {
          created_at: string
          id: string
          nome: string
          observacao: string | null
          unidade_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome: string
          observacao?: string | null
          unidade_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          observacao?: string | null
          unidade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "salas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      servicos: {
        Row: {
          ativo: boolean
          created_at: string
          duracao_min: number
          especialidade_id: string | null
          id: string
          nome: string
          unidade_id: string
          updated_at: string
          valor: number
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          duracao_min?: number
          especialidade_id?: string | null
          id?: string
          nome: string
          unidade_id: string
          updated_at?: string
          valor?: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          duracao_min?: number
          especialidade_id?: string | null
          id?: string
          nome?: string
          unidade_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "servicos_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servicos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      unidades: {
        Row: {
          created_at: string
          criado_por: string | null
          id: string
          nome: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          criado_por?: string | null
          id?: string
          nome: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          id?: string
          nome?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visita_produtos: {
        Row: {
          comissao_pct: number
          created_at: string
          id: string
          nome: string
          produto_id: string | null
          quantidade: number
          unidade_id: string
          updated_at: string
          valor_unit: number
          visita_id: string
        }
        Insert: {
          comissao_pct?: number
          created_at?: string
          id?: string
          nome: string
          produto_id?: string | null
          quantidade?: number
          unidade_id: string
          updated_at?: string
          valor_unit?: number
          visita_id: string
        }
        Update: {
          comissao_pct?: number
          created_at?: string
          id?: string
          nome?: string
          produto_id?: string | null
          quantidade?: number
          unidade_id?: string
          updated_at?: string
          valor_unit?: number
          visita_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visita_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visita_produtos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visita_produtos_visita_id_fkey"
            columns: ["visita_id"]
            isOneToOne: false
            referencedRelation: "visitas"
            referencedColumns: ["id"]
          },
        ]
      }
      visitas: {
        Row: {
          created_at: string
          criado_por: string | null
          data: string | null
          especialidade_id: string | null
          especialista_id: string | null
          etapa: string
          forma_pagamento: string | null
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          observacoes: string | null
          origem: string | null
          paciente_id: string | null
          pagamento: string
          pago_em: string | null
          sala_id: string | null
          servico_id: string | null
          unidade_id: string
          updated_at: string
          valor: number | null
          vendedor: string | null
        }
        Insert: {
          created_at?: string
          criado_por?: string | null
          data?: string | null
          especialidade_id?: string | null
          especialista_id?: string | null
          etapa?: string
          forma_pagamento?: string | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          observacoes?: string | null
          origem?: string | null
          paciente_id?: string | null
          pagamento?: string
          pago_em?: string | null
          sala_id?: string | null
          servico_id?: string | null
          unidade_id: string
          updated_at?: string
          valor?: number | null
          vendedor?: string | null
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          data?: string | null
          especialidade_id?: string | null
          especialista_id?: string | null
          etapa?: string
          forma_pagamento?: string | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          observacoes?: string | null
          origem?: string | null
          paciente_id?: string | null
          pagamento?: string
          pago_em?: string | null
          sala_id?: string | null
          servico_id?: string | null
          unidade_id?: string
          updated_at?: string
          valor?: number | null
          vendedor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitas_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_especialista_id_fkey"
            columns: ["especialista_id"]
            isOneToOne: false
            referencedRelation: "especialistas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_sala_id_fkey"
            columns: ["sala_id"]
            isOneToOne: false
            referencedRelation: "salas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      minha_unidade: { Args: { _user_id: string }; Returns: string }
    }
    Enums: {
      app_role: "master" | "unidade"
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
    Enums: {
      app_role: ["master", "unidade"],
    },
  },
} as const
