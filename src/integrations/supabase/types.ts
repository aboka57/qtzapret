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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          order_id: string | null
          order_number: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          order_id?: string | null
          order_number?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          order_id?: string | null
          order_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      cargos: {
        Row: {
          code: string | null
          created_at: string
          group_name: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          group_name?: string | null
          id?: string
          name: string
        }
        Update: {
          code?: string | null
          created_at?: string
          group_name?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      order_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          id: string
          mime_type: string | null
          order_id: string
          size_bytes: number | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          mime_type?: string | null
          order_id: string
          size_bytes?: number | null
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          mime_type?: string | null
          order_id?: string
          size_bytes?: number | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_attachments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          approval_with: string | null
          archived_at: string | null
          cargo_codes: string[]
          cargo_exclusions: string[]
          cargo_names: string[]
          consignees: string[]
          consignors: string[]
          created_at: string
          created_by: string | null
          custom_kind: string | null
          forwarders: string[]
          full_text: string
          id: string
          issued_by: string | null
          kinds: string[]
          message_kinds: string[]
          notes: string | null
          number: string
          operations: string[]
          operators: string[]
          order_date: string | null
          search_text: string
          station_codes: string[]
          station_exclusions: string[]
          stations_any: string[]
          stations_from: string[]
          stations_to: string[]
          status: Database["public"]["Enums"]["order_status"]
          title: string
          updated_at: string
          updated_by: string | null
          valid_from: string | null
          valid_note: string | null
          valid_to: string | null
          validity_kind: Database["public"]["Enums"]["validity_kind"]
          wagon_exclusions: string[]
          wagon_kinds: string[]
          wagon_ownership: string[]
          wagon_types: string[]
        }
        ComputedFields: never
        Insert: {
          approval_with?: string | null
          archived_at?: string | null
          cargo_codes?: string[]
          cargo_exclusions?: string[]
          cargo_names?: string[]
          consignees?: string[]
          consignors?: string[]
          created_at?: string
          created_by?: string | null
          custom_kind?: string | null
          forwarders?: string[]
          full_text?: string
          id?: string
          issued_by?: string | null
          kinds?: string[]
          message_kinds?: string[]
          notes?: string | null
          number: string
          operations?: string[]
          operators?: string[]
          order_date?: string | null
          search_text?: string
          station_codes?: string[]
          station_exclusions?: string[]
          stations_any?: string[]
          stations_from?: string[]
          stations_to?: string[]
          status?: Database["public"]["Enums"]["order_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
          valid_from?: string | null
          valid_note?: string | null
          valid_to?: string | null
          validity_kind?: Database["public"]["Enums"]["validity_kind"]
          wagon_exclusions?: string[]
          wagon_kinds?: string[]
          wagon_ownership?: string[]
          wagon_types?: string[]
        }
        Update: {
          approval_with?: string | null
          archived_at?: string | null
          cargo_codes?: string[]
          cargo_exclusions?: string[]
          cargo_names?: string[]
          consignees?: string[]
          consignors?: string[]
          created_at?: string
          created_by?: string | null
          custom_kind?: string | null
          forwarders?: string[]
          full_text?: string
          id?: string
          issued_by?: string | null
          kinds?: string[]
          message_kinds?: string[]
          notes?: string | null
          number?: string
          operations?: string[]
          operators?: string[]
          order_date?: string | null
          search_text?: string
          station_codes?: string[]
          station_exclusions?: string[]
          stations_any?: string[]
          stations_from?: string[]
          stations_to?: string[]
          status?: Database["public"]["Enums"]["order_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
          valid_from?: string | null
          valid_note?: string | null
          valid_to?: string | null
          validity_kind?: Database["public"]["Enums"]["validity_kind"]
          wagon_exclusions?: string[]
          wagon_kinds?: string[]
          wagon_ownership?: string[]
          wagon_types?: string[]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          first_name: string | null
          full_name: string | null
          id: string
          job_title: string | null
          last_name: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          first_name?: string | null
          full_name?: string | null
          id: string
          job_title?: string | null
          last_name?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          first_name?: string | null
          full_name?: string | null
          id?: string
          job_title?: string | null
          last_name?: string | null
        }
        Relationships: []
      }
      railway_admins: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      stations: {
        Row: {
          code: string | null
          created_at: string
          id: string
          name: string
          region: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          id?: string
          name: string
          region?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string
          id?: string
          name?: string
          region?: string | null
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
        ComputedFields: never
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
      wagon_types: {
        Row: {
          category: string | null
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      arr_hit: { Args: { arr: string[]; val: string }; Returns: boolean }
      arr_hit_strict: { Args: { arr: string[]; val: string }; Returns: boolean }
      arr_matches: { Args: { arr: string[]; val: string }; Returns: boolean }
      arr_matches_strict: {
        Args: { arr: string[]; val: string }
        Returns: boolean
      }
      check_restrictions: {
        Args: {
          p_cargo?: string
          p_cargo_code?: string
          p_consignee?: string
          p_consignor?: string
          p_date?: string
          p_number?: string
          p_operation?: string
          p_station_to?: string
          p_wagon_kind?: string
          p_wagon_type?: string
        }
        Returns: {
          approval_with: string | null
          archived_at: string | null
          cargo_codes: string[]
          cargo_exclusions: string[]
          cargo_names: string[]
          consignees: string[]
          consignors: string[]
          created_at: string
          created_by: string | null
          custom_kind: string | null
          forwarders: string[]
          full_text: string
          id: string
          issued_by: string | null
          kinds: string[]
          message_kinds: string[]
          notes: string | null
          number: string
          operations: string[]
          operators: string[]
          order_date: string | null
          search_text: string
          station_codes: string[]
          station_exclusions: string[]
          stations_any: string[]
          stations_from: string[]
          stations_to: string[]
          status: Database["public"]["Enums"]["order_status"]
          title: string
          updated_at: string
          updated_by: string | null
          valid_from: string | null
          valid_note: string | null
          valid_to: string | null
          validity_kind: Database["public"]["Enums"]["validity_kind"]
          wagon_exclusions: string[]
          wagon_kinds: string[]
          wagon_ownership: string[]
          wagon_types: string[]
        }[]
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      expire_due_orders: { Args: Record<PropertyKey, never>; Returns: number }
      find_order_duplicates: {
        Args: { p_orders: Json }
        Returns: {
          input_id: string
          order_id: string
          order_number: string
          stations: string[]
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_reserved_employee_position: {
        Args: { p_title: string }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      is_super: { Args: { _user_id: string }; Returns: boolean }
      list_app_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      norm_key: { Args: { v: string }; Returns: string }
      save_employee_profile: {
        Args: { p_first_name: string; p_job_title: string; p_last_name: string }
        Returns: undefined
      }
      set_employee_job_title: {
        Args: { p_job_title: string; p_user_id: string }
        Returns: undefined
      }
      site_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_count: number
          last_added: string
        }[]
      }
      suggest_cargos: {
        Args: { q: string }
        Returns: {
          code: string
          name: string
        }[]
      }
      suggest_stations: {
        Args: { q: string }
        Returns: {
          code: string
          name: string
        }[]
      }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "user"
      order_status:
        | "active"
        | "expired"
        | "cancelled"
        | "archived"
        | "suspended"
      validity_kind: "range" | "from_only" | "unspecified"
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
      app_role: ["super_admin", "admin", "user"],
      order_status: ["active", "expired", "cancelled", "archived", "suspended"],
      validity_kind: ["range", "from_only", "unspecified"],
    },
  },
} as const
