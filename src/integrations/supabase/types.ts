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
      bot_configs: {
        Row: {
          bot: string
          created_at: string
          token: string | null
          updated_at: string
          updated_by: string | null
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          bot: string
          created_at?: string
          token?: string | null
          updated_at?: string
          updated_by?: string | null
          webhook_url?: string | null
        }
        Update: {
          bot?: string
          created_at?: string
          token?: string | null
          updated_at?: string
          updated_by?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      quick_replies: {
        Row: {
          attachments: NonNullable<Json>
          body: string
          created_at: string
          created_by: string | null
          id: string
          is_global: boolean
          service: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_global?: boolean
          service?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_global?: boolean
          service?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_db_configs: {
        Row: {
          dsn: string
          enabled: boolean
          note: string | null
          service: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          dsn: string
          enabled?: boolean
          note?: string | null
          service: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          dsn?: string
          enabled?: boolean
          note?: string | null
          service?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      service_welcome: {
        Row: {
          body: string
          service: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          service: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          service?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          attachments: NonNullable<Json>
          body: string
          created_at: string
          id: string
          sender: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body: string
          created_at?: string
          id?: string
          sender: string
          ticket_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          body?: string
          created_at?: string
          id?: string
          sender?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          ai_handed_off: boolean
          ai_handoff_reason: string | null
          ai_operator_requests: number
          client_id: string | null
          closed_at: string | null
          closed_by_kind: string | null
          closed_by_user_id: string | null
          created_at: string
          first_response_at: string | null
          id: string
          operator_id: string | null
          rated_at: string | null
          rating: number | null
          rating_comment: string | null
          service: string
          source: string
          status: string
          subject: string | null
          telegram_bot: string | null
          telegram_chat_id: number | null
          telegram_user_id: number | null
          telegram_username: string | null
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_handed_off?: boolean
          ai_handoff_reason?: string | null
          ai_operator_requests?: number
          client_id?: string | null
          closed_at?: string | null
          closed_by_kind?: string | null
          closed_by_user_id?: string | null
          created_at?: string
          first_response_at?: string | null
          id?: string
          operator_id?: string | null
          rated_at?: string | null
          rating?: number | null
          rating_comment?: string | null
          service?: string
          source?: string
          status?: string
          subject?: string | null
          telegram_bot?: string | null
          telegram_chat_id?: number | null
          telegram_user_id?: number | null
          telegram_username?: string | null
          topic?: string | null
          updated_at?: string
        }
        Update: {
          ai_handed_off?: boolean
          ai_handoff_reason?: string | null
          ai_operator_requests?: number
          client_id?: string | null
          closed_at?: string | null
          closed_by_kind?: string | null
          closed_by_user_id?: string | null
          created_at?: string
          first_response_at?: string | null
          id?: string
          operator_id?: string | null
          rated_at?: string | null
          rating?: number | null
          rating_comment?: string | null
          service?: string
          source?: string
          status?: string
          subject?: string | null
          telegram_bot?: string | null
          telegram_chat_id?: number | null
          telegram_user_id?: number | null
          telegram_username?: string | null
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      telegram_sessions: {
        Row: {
          bot: string
          chat_id: number
          created_at: string
          rated_ticket_id: string | null
          start_param: string | null
          state: string
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bot: string
          chat_id: number
          created_at?: string
          rated_ticket_id?: string | null
          start_param?: string | null
          state?: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          bot?: string
          chat_id?: number
          created_at?: string
          rated_ticket_id?: string | null
          start_param?: string | null
          state?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      telegram_subscribers: {
        Row: {
          blocked: boolean
          bot: string
          chat_id: number
          first_name: string | null
          last_name: string | null
          source_key: string | null
          subscribed_at: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          blocked?: boolean
          bot: string
          chat_id: number
          first_name?: string | null
          last_name?: string | null
          source_key?: string | null
          subscribed_at?: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          blocked?: boolean
          bot?: string
          chat_id?: number
          first_name?: string | null
          last_name?: string | null
          source_key?: string | null
          subscribed_at?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      user_activity: {
        Row: {
          ip: string | null
          minute: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ip?: string | null
          minute: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          ip?: string | null
          minute?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_credentials: {
        Row: {
          password: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          password: string
          updated_at?: string
          user_id: string
        }
        Update: {
          password?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_flags: {
        Row: {
          is_senior: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          is_senior?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          is_senior?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          service: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          service?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          service?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_service: {
        Args: { _service: string; _user_id: string }
        Returns: boolean
      }
      get_user_activity_daily: {
        Args: { _from: string; _to: string }
        Returns: {
          first_seen: string
          last_seen: string
          minutes_online: number
          tickets_closed: number
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_senior: { Args: { _user_id: string }; Returns: boolean }
      operator_service: { Args: { _user_id: string }; Returns: string }
      operator_services: { Args: { _user_id: string }; Returns: string[] }
      reassign_ticket: {
        Args: { _new_operator: string; _ticket_id: string }
        Returns: undefined
      }
      record_user_activity: {
        Args: { _ip: string; _ua: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "operator" | "admin"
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
      app_role: ["operator", "admin"],
    },
  },
} as const
