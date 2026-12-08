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
      consulta_adjuntos: {
        Row: {
          consulta_id: string
          created_at: string
          id: string
          nombre: string
          path: string
          tamano: number
          tipo_mime: string | null
        }
        ComputedFields: never
        Insert: {
          consulta_id: string
          created_at?: string
          id?: string
          nombre: string
          path: string
          tamano: number
          tipo_mime?: string | null
        }
        Update: {
          consulta_id?: string
          created_at?: string
          id?: string
          nombre?: string
          path?: string
          tamano?: number
          tipo_mime?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consulta_adjuntos_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
        ]
      }
      consulta_eventos: {
        Row: {
          autor_id: string | null
          autor_nombre: string | null
          consulta_id: string
          created_at: string
          estado: Database["public"]["Enums"]["consulta_estado"] | null
          id: string
          mensaje: string | null
          tipo: string
          visible_medico: boolean
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          autor_nombre?: string | null
          consulta_id: string
          created_at?: string
          estado?: Database["public"]["Enums"]["consulta_estado"] | null
          id?: string
          mensaje?: string | null
          tipo: string
          visible_medico?: boolean
        }
        Update: {
          autor_id?: string | null
          autor_nombre?: string | null
          consulta_id?: string
          created_at?: string
          estado?: Database["public"]["Enums"]["consulta_estado"] | null
          id?: string
          mensaje?: string | null
          tipo?: string
          visible_medico?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "consulta_eventos_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
        ]
      }
      consultas: {
        Row: {
          asignado_a: string | null
          clave_hash: string | null
          client_key: string
          codigo: string | null
          created_at: string
          descripcion: string
          email: string
          estado: Database["public"]["Enums"]["consulta_estado"]
          id: string
          matricula: string | null
          motivo: string
          nombre: string
          numero: number
          periodo_anio: number
          periodo_mes: number
          sede_id: string | null
          sede_nombre: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asignado_a?: string | null
          clave_hash?: string | null
          client_key: string
          codigo?: never
          created_at?: string
          descripcion: string
          email: string
          estado?: Database["public"]["Enums"]["consulta_estado"]
          id?: string
          matricula?: string | null
          motivo: string
          nombre: string
          numero?: number
          periodo_anio: number
          periodo_mes: number
          sede_id?: string | null
          sede_nombre: string
          tipo: string
          updated_at?: string
        }
        Update: {
          asignado_a?: string | null
          clave_hash?: string | null
          client_key?: string
          codigo?: never
          created_at?: string
          descripcion?: string
          email?: string
          estado?: Database["public"]["Enums"]["consulta_estado"]
          id?: string
          matricula?: string | null
          motivo?: string
          nombre?: string
          numero?: number
          periodo_anio?: number
          periodo_mes?: number
          sede_id?: string | null
          sede_nombre?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultas_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nombre: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          nombre?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nombre?: string | null
        }
        Relationships: []
      }
      rate_limit_intentos: {
        Row: {
          clave: string
          created_at: string
          id: number
        }
        ComputedFields: never
        Insert: {
          clave: string
          created_at?: string
          id?: number
        }
        Update: {
          clave?: string
          created_at?: string
          id?: number
        }
        Relationships: []
      }
      sedes: {
        Row: {
          activa: boolean
          created_at: string
          id: string
          nombre: string
          responsable_id: string | null
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          created_at?: string
          id?: string
          nombre: string
          responsable_id?: string | null
        }
        Update: {
          activa?: boolean
          created_at?: string
          id?: string
          nombre?: string
          responsable_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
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
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      rate_limit_hit: {
        Args: { _clave: string; _max: number; _ventana_segundos: number }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "responsable"
      consulta_estado: "pendiente" | "en_analisis" | "resuelto"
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
      app_role: ["admin", "responsable"],
      consulta_estado: ["pendiente", "en_analisis", "resuelto"],
    },
  },
} as const
