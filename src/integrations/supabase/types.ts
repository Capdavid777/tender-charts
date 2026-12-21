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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      annual_summary: {
        Row: {
          average_rate: number | null
          created_at: string
          id: string
          occupancy_percentage: number | null
          total_revenue: number
          total_rooms_sold: number
          year: number
        }
        ComputedFields: never
        Insert: {
          average_rate?: number | null
          created_at?: string
          id?: string
          occupancy_percentage?: number | null
          total_revenue?: number
          total_rooms_sold?: number
          year: number
        }
        Update: {
          average_rate?: number | null
          created_at?: string
          id?: string
          occupancy_percentage?: number | null
          total_revenue?: number
          total_rooms_sold?: number
          year?: number
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          created_at: string
          id: string
          setting_key: string
          setting_value: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          setting_key: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          setting_key?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      changelog_entries: {
        Row: {
          body: string
          created_at: string
          id: string
          published_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          published_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          published_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_revenue: {
        Row: {
          average_rate: number | null
          created_at: string
          date: string
          id: string
          occupancy: number | null
          revenue: number
          room_type_id: string | null
          rooms_sold: number
          source: string
        }
        ComputedFields: never
        Insert: {
          average_rate?: number | null
          created_at?: string
          date: string
          id?: string
          occupancy?: number | null
          revenue?: number
          room_type_id?: string | null
          rooms_sold?: number
          source?: string
        }
        Update: {
          average_rate?: number | null
          created_at?: string
          date?: string
          id?: string
          occupancy?: number | null
          revenue?: number
          room_type_id?: string | null
          rooms_sold?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_revenue_room_type_id_fkey"
            columns: ["room_type_id"]
            isOneToOne: false
            referencedRelation: "room_types"
            referencedColumns: ["id"]
          },
        ]
      }
      data_uploads: {
        Row: {
          filename: string
          id: string
          records_imported: number | null
          status: string | null
          uploaded_at: string
        }
        ComputedFields: never
        Insert: {
          filename: string
          id?: string
          records_imported?: number | null
          status?: string | null
          uploaded_at?: string
        }
        Update: {
          filename?: string
          id?: string
          records_imported?: number | null
          status?: string | null
          uploaded_at?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      login_attempts: {
        Row: {
          attempted_at: string
          id: string
          ip_address: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          id?: string
          ip_address: string
        }
        Update: {
          attempted_at?: string
          id?: string
          ip_address?: string
        }
        Relationships: []
      }
      monthly_analyses: {
        Row: {
          content: string
          created_at: string
          id: string
          month: number
          summary: string
          title: string
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          month: number
          summary?: string
          title?: string
          updated_at?: string
          year: number
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          month?: number
          summary?: string
          title?: string
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      monthly_targets: {
        Row: {
          available_rooms: number
          breakeven_occupancy: number | null
          breakeven_rate: number | null
          created_at: string
          id: string
          month: number
          out_of_service_nights: number
          room_cost_per_occupied: number | null
          target_occupancy: number | null
          target_revenue: number
          year: number
        }
        ComputedFields: never
        Insert: {
          available_rooms?: number
          breakeven_occupancy?: number | null
          breakeven_rate?: number | null
          created_at?: string
          id?: string
          month: number
          out_of_service_nights?: number
          room_cost_per_occupied?: number | null
          target_occupancy?: number | null
          target_revenue?: number
          year: number
        }
        Update: {
          available_rooms?: number
          breakeven_occupancy?: number | null
          breakeven_rate?: number | null
          created_at?: string
          id?: string
          month?: number
          out_of_service_nights?: number
          room_cost_per_occupied?: number | null
          target_occupancy?: number | null
          target_revenue?: number
          year?: number
        }
        Relationships: []
      }
      other_income: {
        Row: {
          created_at: string
          id: string
          month: number
          product_type: string
          revenue: number
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          month: number
          product_type: string
          revenue?: number
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          month?: number
          product_type?: string
          revenue?: number
          year?: number
        }
        Relationships: []
      }
      room_types: {
        Row: {
          breakeven_rate: number | null
          created_at: string
          id: string
          name: string
          total_rooms: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          breakeven_rate?: number | null
          created_at?: string
          id?: string
          name: string
          total_rooms?: number
          updated_at?: string
        }
        Update: {
          breakeven_rate?: number | null
          created_at?: string
          id?: string
          name?: string
          total_rooms?: number
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      website_analytics_reports: {
        Row: {
          bookings_by_country: NonNullable<Json>
          created_at: string
          daily_revenue: NonNullable<Json>
          daily_traffic: NonNullable<Json>
          device_mix: NonNullable<Json>
          executive_summary: string | null
          generated_on: string
          id: string
          insights: NonNullable<Json>
          month: string
          promotions_note: string | null
          revenue_by_payment: NonNullable<Json>
          revenue_by_room_type: NonNullable<Json>
          summary: NonNullable<Json>
          top_pages: NonNullable<Json>
          traffic_sources: NonNullable<Json>
          updated_at: string
          visitor_countries: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          bookings_by_country?: NonNullable<Json>
          created_at?: string
          daily_revenue?: NonNullable<Json>
          daily_traffic?: NonNullable<Json>
          device_mix?: NonNullable<Json>
          executive_summary?: string | null
          generated_on: string
          id?: string
          insights?: NonNullable<Json>
          month: string
          promotions_note?: string | null
          revenue_by_payment?: NonNullable<Json>
          revenue_by_room_type?: NonNullable<Json>
          summary?: NonNullable<Json>
          top_pages?: NonNullable<Json>
          traffic_sources?: NonNullable<Json>
          updated_at?: string
          visitor_countries?: NonNullable<Json>
        }
        Update: {
          bookings_by_country?: NonNullable<Json>
          created_at?: string
          daily_revenue?: NonNullable<Json>
          daily_traffic?: NonNullable<Json>
          device_mix?: NonNullable<Json>
          executive_summary?: string | null
          generated_on?: string
          id?: string
          insights?: NonNullable<Json>
          month?: string
          promotions_note?: string | null
          revenue_by_payment?: NonNullable<Json>
          revenue_by_room_type?: NonNullable<Json>
          summary?: NonNullable<Json>
          top_pages?: NonNullable<Json>
          traffic_sources?: NonNullable<Json>
          updated_at?: string
          visitor_countries?: NonNullable<Json>
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      hash_password: { Args: { plain_password: string }; Returns: string }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      verify_password: {
        Args: { input_password: string; stored_hash: string }
        Returns: boolean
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
