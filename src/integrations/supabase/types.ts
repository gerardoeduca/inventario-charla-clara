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
      audit_log: {
        Row: {
          action: string
          actor_id: string
          availability: string | null
          consulted_ids: string[]
          details: string | null
          id: string
          intention: string
          log_line: string
          matched_branches: string[]
          matched_skus: string[]
          occurred_at: string
          query_text: string | null
          response_payload: Json | null
          response_text: string | null
          result: string
          source_name: string | null
        }
        Insert: {
          action: string
          actor_id: string
          availability?: string | null
          consulted_ids?: string[]
          details?: string | null
          id?: string
          intention: string
          log_line: string
          matched_branches?: string[]
          matched_skus?: string[]
          occurred_at?: string
          query_text?: string | null
          response_payload?: Json | null
          response_text?: string | null
          result: string
          source_name?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          availability?: string | null
          consulted_ids?: string[]
          details?: string | null
          id?: string
          intention?: string
          log_line?: string
          matched_branches?: string[]
          matched_skus?: string[]
          occurred_at?: string
          query_text?: string | null
          response_payload?: Json | null
          response_text?: string | null
          result?: string
          source_name?: string | null
        }
        Relationships: []
      }
      inventory: {
        Row: {
          color: string
          estado_inventario: string
          id_registro: string
          producto: string
          sku: string
          sucursal: string
          talla: string
          ultima_actualizacion: string
          unidades_disponibles: number
        }
        Insert: {
          color: string
          estado_inventario: string
          id_registro: string
          producto: string
          sku: string
          sucursal: string
          talla: string
          ultima_actualizacion: string
          unidades_disponibles: number
        }
        Update: {
          color?: string
          estado_inventario?: string
          id_registro?: string
          producto?: string
          sku?: string
          sucursal?: string
          talla?: string
          ultima_actualizacion?: string
          unidades_disponibles?: number
        }
        Relationships: []
      }
      reservations: {
        Row: {
          cliente: string | null
          code: string
          color: string
          created_at: string
          created_by: string
          estado: string
          id: string
          modalidad: string
          notas: string | null
          producto: string
          sku: string
          sucursal_destino: string
          sucursal_origen: string
          talla: string
          telefono: string | null
          updated_at: string
        }
        Insert: {
          cliente?: string | null
          code?: string
          color: string
          created_at?: string
          created_by: string
          estado?: string
          id?: string
          modalidad: string
          notas?: string | null
          producto: string
          sku: string
          sucursal_destino: string
          sucursal_origen: string
          talla: string
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          cliente?: string | null
          code?: string
          color?: string
          created_at?: string
          created_by?: string
          estado?: string
          id?: string
          modalidad?: string
          notas?: string | null
          producto?: string
          sku?: string
          sucursal_destino?: string
          sucursal_origen?: string
          talla?: string
          telefono?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      simulated_sales: {
        Row: {
          categoria: string
          color: string
          fecha: string
          id: string
          is_simulated: boolean
          precio_unitario_cop: number
          producto: string
          simulation_version: string
          sku: string
          source_record: string
          sucursal: string
          talla: string
          total_cop: number | null
          unidades: number
        }
        Insert: {
          categoria: string
          color: string
          fecha: string
          id: string
          is_simulated?: boolean
          precio_unitario_cop: number
          producto: string
          simulation_version?: string
          sku: string
          source_record: string
          sucursal: string
          talla: string
          total_cop?: number | null
          unidades: number
        }
        Update: {
          categoria?: string
          color?: string
          fecha?: string
          id?: string
          is_simulated?: boolean
          precio_unitario_cop?: number
          producto?: string
          simulation_version?: string
          sku?: string
          source_record?: string
          sucursal?: string
          talla?: string
          total_cop?: number | null
          unidades?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      bootstrap_first_admin: {
        Args: { _actor_id: string; _owner_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      record_import_audit: {
        Args: {
          _action: string
          _actor_id: string
          _details: string
          _result: string
          _source_name: string
        }
        Returns: string
      }
      record_query_audit: {
        Args: {
          _action: string
          _actor_id: string
          _consulted_ids: string[]
          _intention: string
          _result: string
        }
        Returns: string
      }
      record_query_audit_detailed: {
        Args: {
          _action: string
          _actor_id: string
          _availability: string
          _consulted_ids: string[]
          _intention: string
          _matched_branches: string[]
          _matched_skus: string[]
          _query_text: string
          _response_payload: Json
          _response_text: string
          _result: string
        }
        Returns: string
      }
      replace_inventory: {
        Args: { _actor_id: string; _rows: Json; _source_name: string }
        Returns: number
      }
    }
    Enums: {
      app_role: "vendor" | "admin"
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
      app_role: ["vendor", "admin"],
    },
  },
} as const
