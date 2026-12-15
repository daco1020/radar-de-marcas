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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admins: {
        Row: {
          creado: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          creado?: string
          user_id: string
        }
        Update: {
          creado?: string
          user_id?: string
        }
        Relationships: []
      }
      creditos: {
        Row: {
          actualizado: string
          ilimitado: boolean
          mensual_hasta: string | null
          saldo: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado?: string
          ilimitado?: boolean
          mensual_hasta?: string | null
          saldo?: number
          user_id: string
        }
        Update: {
          actualizado?: string
          ilimitado?: boolean
          mensual_hasta?: string | null
          saldo?: number
          user_id?: string
        }
        Relationships: []
      }
      pagos: {
        Row: {
          actualizado: string
          bold_payment_id: string | null
          creado: string
          estado: string
          id: string
          informes: number
          moneda: string
          monto: number
          order_id: string
          paquete_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado?: string
          bold_payment_id?: string | null
          creado?: string
          estado?: string
          id?: string
          informes: number
          moneda?: string
          monto: number
          order_id: string
          paquete_id: string
          user_id: string
        }
        Update: {
          actualizado?: string
          bold_payment_id?: string | null
          creado?: string
          estado?: string
          id?: string
          informes?: number
          moneda?: string
          monto?: number
          order_id?: string
          paquete_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagos_paquete_id_fkey"
            columns: ["paquete_id"]
            isOneToOne: false
            referencedRelation: "paquetes"
            referencedColumns: ["id"]
          },
        ]
      }
      paquetes: {
        Row: {
          activo: boolean
          id: string
          informes: number
          nombre: string
          orden: number
          precio_usd: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          id: string
          informes: number
          nombre: string
          orden?: number
          precio_usd: number
          tipo?: string
        }
        Update: {
          activo?: boolean
          id?: string
          informes?: number
          nombre?: string
          orden?: number
          precio_usd?: number
          tipo?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          company: string | null
          created_at: string
          full_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          full_name?: string | null
          id: string
        }
        Update: {
          company?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      report_jobs: {
        Row: {
          actualizado: string
          estado: NonNullable<Json>
          fase: number
          intentos: number
          lock_until: string | null
          report_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado?: string
          estado?: NonNullable<Json>
          fase?: number
          intentos?: number
          lock_until?: string | null
          report_id: string
        }
        Update: {
          actualizado?: string
          estado?: NonNullable<Json>
          fase?: number
          intentos?: number
          lock_until?: string | null
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_jobs_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: true
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          brand_name: string
          cost_cop: number | null
          created_at: string
          domain: string
          error: string | null
          finished_at: string | null
          html_path: string | null
          id: string
          ig_followers: number | null
          ig_username: string | null
          meta_page_id: string
          meta_page_name: string | null
          pdf_path: string | null
          period: string
          started_at: string | null
          status: Database["public"]["Enums"]["report_status"]
          steps: NonNullable<Json>
          user_id: string
          uso: string
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          brand_name: string
          cost_cop?: number | null
          created_at?: string
          domain: string
          error?: string | null
          finished_at?: string | null
          html_path?: string | null
          id?: string
          ig_followers?: number | null
          ig_username?: string | null
          meta_page_id: string
          meta_page_name?: string | null
          pdf_path?: string | null
          period?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          steps?: NonNullable<Json>
          user_id?: string
          uso?: string
          worker_id?: string | null
        }
        Update: {
          brand_name?: string
          cost_cop?: number | null
          created_at?: string
          domain?: string
          error?: string | null
          finished_at?: string | null
          html_path?: string | null
          id?: string
          ig_followers?: number | null
          ig_username?: string | null
          meta_page_id?: string
          meta_page_name?: string | null
          pdf_path?: string | null
          period?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          steps?: NonNullable<Json>
          user_id?: string
          uso?: string
          worker_id?: string | null
        }
        Relationships: []
      }
      visitas: {
        Row: {
          creado: string
          dispositivo: string | null
          id: number
          referente: string | null
          ruta: string
          sesion: string
          user_id: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          visitante: string
        }
        ComputedFields: never
        Insert: {
          creado?: string
          dispositivo?: string | null
          id?: never
          referente?: string | null
          ruta: string
          sesion: string
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visitante: string
        }
        Update: {
          creado?: string
          dispositivo?: string | null
          id?: never
          referente?: string | null
          ruta?: string
          sesion?: string
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visitante?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acreditar_pago: {
        Args: { p_order: string; p_payment: string }
        Returns: number
      }
      es_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      motor_secret_ok: { Args: { p: string }; Returns: boolean }
      registrar_visita: {
        Args: {
          p_dispositivo?: string
          p_referente?: string
          p_ruta: string
          p_sesion: string
          p_utm_campaign?: string
          p_utm_medium?: string
          p_utm_source?: string
          p_visitante: string
        }
        Returns: undefined
      }
      resumen_analitica: { Args: { p_dias?: number }; Returns: Json }
    }
    Enums: {
      report_status: "queued" | "running" | "done" | "error"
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
      report_status: ["queued", "running", "done", "error"],
    },
  },
} as const
