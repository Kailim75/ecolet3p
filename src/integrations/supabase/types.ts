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
      alma_authorizations: {
        Row: {
          alma_payment_id: string | null
          amount_cents: number
          approved_plan: NonNullable<Json>
          approved_registration_update: string
          approved_session_update: string
          code_hash: string
          contract_ref: string
          expires_at: string
          facture_id: string | null
          installments_count: number
          offer_id: string
          payable_from: string
          payment_recorded_at: string | null
          registration_id: string
          revoked_at: string | null
          schedule_ref: string
          session_id: string
          signed_on: string
          used_at: string | null
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          alma_payment_id?: string | null
          amount_cents: number
          approved_plan: NonNullable<Json>
          approved_registration_update: string
          approved_session_update: string
          code_hash: string
          contract_ref: string
          expires_at: string
          facture_id?: string | null
          installments_count: number
          offer_id: string
          payable_from: string
          payment_recorded_at?: string | null
          registration_id: string
          revoked_at?: string | null
          schedule_ref: string
          session_id: string
          signed_on: string
          used_at?: string | null
          verified_at: string
        }
        Update: {
          alma_payment_id?: string | null
          amount_cents?: number
          approved_plan?: NonNullable<Json>
          approved_registration_update?: string
          approved_session_update?: string
          code_hash?: string
          contract_ref?: string
          expires_at?: string
          facture_id?: string | null
          installments_count?: number
          offer_id?: string
          payable_from?: string
          payment_recorded_at?: string | null
          registration_id?: string
          revoked_at?: string | null
          schedule_ref?: string
          session_id?: string
          signed_on?: string
          used_at?: string | null
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alma_authorizations_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: true
            referencedRelation: "pre_registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alma_authorizations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "formation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          created_at: string
          email: string
          first_name: string
          formation_choice: string
          id: string
          last_name: string
          notes: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_date: string
          appointment_time: string
          created_at?: string
          email: string
          first_name: string
          formation_choice: string
          id?: string
          last_name: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          created_at?: string
          email?: string
          first_name?: string
          formation_choice?: string
          id?: string
          last_name?: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_requests: {
        Row: {
          created_at: string
          email: string
          formation: string | null
          full_name: string
          id: string
          message: string | null
          phone: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          formation?: string | null
          full_name: string
          id?: string
          message?: string | null
          phone: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          formation?: string | null
          full_name?: string
          id?: string
          message?: string | null
          phone?: string
          status?: string
        }
        Relationships: []
      }
      crm_lead_outbox: {
        Row: {
          attempts: number
          created_at: string
          crm_result: string | null
          id: string
          last_attempt_at: string | null
          last_error: string | null
          lock_token: string | null
          locked_until: string | null
          next_attempt_at: string
          sent_at: string | null
          source_id: string
          source_table: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          crm_result?: string | null
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          lock_token?: string | null
          locked_until?: string | null
          next_attempt_at?: string
          sent_at?: string | null
          source_id: string
          source_table: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          crm_result?: string | null
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          lock_token?: string | null
          locked_until?: string | null
          next_attempt_at?: string
          sent_at?: string | null
          source_id?: string
          source_table?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      driving_bookings: {
        Row: {
          cancelled_at: string | null
          created_at: string
          exam_result_id: string
          id: string
          phone: string
          slot_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          exam_result_id: string
          id?: string
          phone: string
          slot_id: string
          status?: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          exam_result_id?: string
          id?: string
          phone?: string
          slot_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "driving_bookings_exam_result_id_fkey"
            columns: ["exam_result_id"]
            isOneToOne: false
            referencedRelation: "exam_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driving_bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "driving_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      driving_slots: {
        Row: {
          capacity: number
          created_at: string
          duration_minutes: number
          exam_categories: string[]
          id: string
          is_open: boolean
          location: string
          notes: string | null
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          created_at?: string
          duration_minutes?: number
          exam_categories?: string[]
          id?: string
          is_open?: boolean
          location?: string
          notes?: string | null
          starts_at: string
          updated_at?: string
        }
        Update: {
          capacity?: number
          created_at?: string
          duration_minutes?: number
          exam_categories?: string[]
          id?: string
          is_open?: boolean
          location?: string
          notes?: string | null
          starts_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_logs: {
        Row: {
          created_at: string
          email_type: string
          error_message: string | null
          id: string
          metadata: Json | null
          recipient_email: string
          resend_id: string | null
          status: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_type: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          recipient_email: string
          resend_id?: string | null
          status?: string
          subject: string
        }
        Update: {
          created_at?: string
          email_type?: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          recipient_email?: string
          resend_id?: string | null
          status?: string
          subject?: string
        }
        Relationships: []
      }
      exam_result_lookups: {
        Row: {
          created_at: string
          id: number
          ip_hash: string
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          ip_hash: string
          success?: boolean
        }
        Update: {
          created_at?: string
          id?: never
          ip_hash?: string
          success?: boolean
        }
        Relationships: []
      }
      exam_results: {
        Row: {
          attestation_path: string | null
          birth_date: string
          civility: string | null
          comment: string | null
          created_at: string
          department: string | null
          dossier_number: string
          email: string | null
          exam_date: string | null
          exam_type: string
          expires_at: string
          full_name: string
          global_score: number | null
          id: string
          is_published: boolean
          result: string
          session_label: string
          subjects: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attestation_path?: string | null
          birth_date: string
          civility?: string | null
          comment?: string | null
          created_at?: string
          department?: string | null
          dossier_number: string
          email?: string | null
          exam_date?: string | null
          exam_type: string
          expires_at?: string
          full_name: string
          global_score?: number | null
          id?: string
          is_published?: boolean
          result: string
          session_label: string
          subjects?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          attestation_path?: string | null
          birth_date?: string
          civility?: string | null
          comment?: string | null
          created_at?: string
          department?: string | null
          dossier_number?: string
          email?: string | null
          exam_date?: string | null
          exam_type?: string
          expires_at?: string
          full_name?: string
          global_score?: number | null
          id?: string
          is_published?: boolean
          result?: string
          session_label?: string
          subjects?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      formation_sessions: {
        Row: {
          created_at: string
          current_participants: number
          end_date: string | null
          end_time: string
          formation_id: string
          id: string
          location: string | null
          max_participants: number
          notes: string | null
          price_override: number | null
          source_id: string | null
          start_date: string
          start_time: string
          status: string
          updated_at: string
          web_duration_hours: number | null
          web_mode: string | null
          web_schedule: string | null
          web_title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_participants?: number
          end_date?: string | null
          end_time?: string
          formation_id: string
          id?: string
          location?: string | null
          max_participants?: number
          notes?: string | null
          price_override?: number | null
          source_id?: string | null
          start_date: string
          start_time?: string
          status?: string
          updated_at?: string
          web_duration_hours?: number | null
          web_mode?: string | null
          web_schedule?: string | null
          web_title?: string | null
        }
        Update: {
          created_at?: string
          current_participants?: number
          end_date?: string | null
          end_time?: string
          formation_id?: string
          id?: string
          location?: string | null
          max_participants?: number
          notes?: string | null
          price_override?: number | null
          source_id?: string | null
          start_date?: string
          start_time?: string
          status?: string
          updated_at?: string
          web_duration_hours?: number | null
          web_mode?: string | null
          web_schedule?: string | null
          web_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "formation_sessions_formation_id_fkey"
            columns: ["formation_id"]
            isOneToOne: false
            referencedRelation: "formations"
            referencedColumns: ["id"]
          },
        ]
      }
      formations: {
        Row: {
          category: string
          created_at: string
          description: string | null
          display_order: number
          duration: string
          features: string[] | null
          icon: string | null
          id: string
          is_active: boolean
          price: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          display_order?: number
          duration: string
          features?: string[] | null
          icon?: string | null
          id?: string
          is_active?: boolean
          price?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          display_order?: number
          duration?: string
          features?: string[] | null
          icon?: string | null
          id?: string
          is_active?: boolean
          price?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          source: string | null
          status: string
          subscribed_at: string
          unsubscribe_token: string
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          source?: string | null
          status?: string
          subscribed_at?: string
          unsubscribe_token?: string
        }
        Update: {
          email?: string
          id?: string
          source?: string | null
          status?: string
          subscribed_at?: string
          unsubscribe_token?: string
        }
        Relationships: []
      }
      practical_exams: {
        Row: {
          admitted: boolean | null
          convocation_path: string | null
          created_at: string
          department: string | null
          exam_date: string
          exam_result_id: string
          exam_time: string | null
          id: string
          location: string | null
          notes: string | null
          result_path: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admitted?: boolean | null
          convocation_path?: string | null
          created_at?: string
          department?: string | null
          exam_date: string
          exam_result_id: string
          exam_time?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          result_path?: string | null
          updated_at?: string
        }
        Update: {
          admitted?: boolean | null
          convocation_path?: string | null
          created_at?: string
          department?: string | null
          exam_date?: string
          exam_result_id?: string
          exam_time?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          result_path?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "practical_exams_exam_result_id_fkey"
            columns: ["exam_result_id"]
            isOneToOne: true
            referencedRelation: "exam_results"
            referencedColumns: ["id"]
          },
        ]
      }
      pre_registrations: {
        Row: {
          created_at: string
          crm_session_snapshot: Json | null
          email: string
          first_name: string
          formation_duration: string
          formation_title: string
          id: string
          last_name: string
          message: string | null
          phone: string
          session_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crm_session_snapshot?: Json | null
          email: string
          first_name: string
          formation_duration: string
          formation_title: string
          id?: string
          last_name: string
          message?: string | null
          phone: string
          session_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          crm_session_snapshot?: Json | null
          email?: string
          first_name?: string
          formation_duration?: string
          formation_title?: string
          id?: string
          last_name?: string
          message?: string | null
          phone?: string
          session_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pre_registrations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "formation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_audits: {
        Row: {
          audit_data: NonNullable<Json>
          created_at: string
          id: string
          overall_score: number
          pages_count: number
          total_errors: number
          total_warnings: number
        }
        ComputedFields: never
        Insert: {
          audit_data: NonNullable<Json>
          created_at?: string
          id?: string
          overall_score: number
          pages_count?: number
          total_errors?: number
          total_warnings?: number
        }
        Update: {
          audit_data?: NonNullable<Json>
          created_at?: string
          id?: string
          overall_score?: number
          pages_count?: number
          total_errors?: number
          total_warnings?: number
        }
        Relationships: []
      }
      seo_fixes: {
        Row: {
          ai_explanation: string | null
          audit_id: string | null
          category: string
          created_at: string
          current_value: string | null
          fix_type: string
          id: string
          impact: string
          page_url: string
          proposed_value: string
          reviewed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          ai_explanation?: string | null
          audit_id?: string | null
          category: string
          created_at?: string
          current_value?: string | null
          fix_type: string
          id?: string
          impact?: string
          page_url: string
          proposed_value: string
          reviewed_at?: string | null
          status?: string
        }
        Update: {
          ai_explanation?: string | null
          audit_id?: string | null
          category?: string
          created_at?: string
          current_value?: string | null
          fix_type?: string
          id?: string
          impact?: string
          page_url?: string
          proposed_value?: string
          reviewed_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_fixes_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "seo_audits"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_overrides: {
        Row: {
          created_at: string
          field: string
          id: string
          page_url: string
          source_fix_id: string | null
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field: string
          id?: string
          page_url: string
          source_fix_id?: string | null
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          field?: string
          id?: string
          page_url?: string
          source_fix_id?: string | null
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_overrides_source_fix_id_fkey"
            columns: ["source_fix_id"]
            isOneToOne: false
            referencedRelation: "seo_fixes"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_redirects: {
        Row: {
          cannibalization_keyword: string | null
          created_at: string
          from_path: string
          hit_count: number
          id: string
          is_active: boolean
          notes: string | null
          redirect_type: number
          source: string
          to_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cannibalization_keyword?: string | null
          created_at?: string
          from_path: string
          hit_count?: number
          id?: string
          is_active?: boolean
          notes?: string | null
          redirect_type?: number
          source?: string
          to_path: string
          updated_at?: string
        }
        Update: {
          cannibalization_keyword?: string | null
          created_at?: string
          from_path?: string
          hit_count?: number
          id?: string
          is_active?: boolean
          notes?: string | null
          redirect_type?: number
          source?: string
          to_path?: string
          updated_at?: string
        }
        Relationships: []
      }
      simulations: {
        Row: {
          appointment_id: string | null
          avg_fare: number
          created_at: string
          days_per_week: number
          email: string | null
          first_name: string | null
          formation_roi_months: number | null
          hours_per_day: number
          id: string
          last_name: string | null
          monthly_charges: number | null
          monthly_net: number | null
          monthly_revenue: number | null
          phone: string | null
          profession: string
          projection_12m: Json | null
          rides_per_hour: number
          scenario_optimized: Json | null
          scenario_standard: Json | null
          simulation_level: number
          source: string | null
          updated_at: string
          vehicle_type: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          avg_fare?: number
          created_at?: string
          days_per_week?: number
          email?: string | null
          first_name?: string | null
          formation_roi_months?: number | null
          hours_per_day?: number
          id?: string
          last_name?: string | null
          monthly_charges?: number | null
          monthly_net?: number | null
          monthly_revenue?: number | null
          phone?: string | null
          profession?: string
          projection_12m?: Json | null
          rides_per_hour?: number
          scenario_optimized?: Json | null
          scenario_standard?: Json | null
          simulation_level?: number
          source?: string | null
          updated_at?: string
          vehicle_type?: string | null
        }
        Update: {
          appointment_id?: string | null
          avg_fare?: number
          created_at?: string
          days_per_week?: number
          email?: string | null
          first_name?: string | null
          formation_roi_months?: number | null
          hours_per_day?: number
          id?: string
          last_name?: string | null
          monthly_charges?: number | null
          monthly_net?: number | null
          monthly_revenue?: number | null
          phone?: string | null
          profession?: string
          projection_12m?: Json | null
          rides_per_hour?: number
          scenario_optimized?: Json | null
          scenario_standard?: Json | null
          simulation_level?: number
          source?: string | null
          updated_at?: string
          vehicle_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "simulations_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      student_documents: {
        Row: {
          audience: string
          created_at: string
          description: string | null
          exam_categories: string[]
          file_path: string
          id: string
          is_published: boolean
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          created_at?: string
          description?: string | null
          exam_categories?: string[]
          file_path: string
          id?: string
          is_published?: boolean
          sort_order?: number
          title: string
        }
        Update: {
          audience?: string
          created_at?: string
          description?: string | null
          exam_categories?: string[]
          file_path?: string
          id?: string
          is_published?: boolean
          sort_order?: number
          title?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      alma_session_offer: {
        Args: {
          begins: string
          category: string
          modality: string
          title: string
        }
        Returns: string
      }
      book_driving_slot: {
        Args: {
          p_exam_result_id: string
          p_max_active?: number
          p_min_notice?: string
          p_phone: string
          p_slot_id: string
        }
        Returns: string
      }
      book_exam_driving_slot: {
        Args: {
          p_exam_result_id: string
          p_expected_exam_date: string
          p_expected_start: string
          p_phone: string
          p_slot_id: string
          p_token_hash: string
        }
        Returns: string
      }
      claim_alma_authorization: { Args: { p_hash: string }; Returns: Json }
      crm_claim_leads: {
        Args: { p_lease_seconds?: number; p_limit?: number }
        Returns: {
          attempts: number
          created_at: string
          crm_result: string | null
          id: string
          last_attempt_at: string | null
          last_error: string | null
          lock_token: string | null
          locked_until: string | null
          next_attempt_at: string
          sent_at: string | null
          source_id: string
          source_table: string
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "crm_lead_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      crm_complete_lead: {
        Args: {
          p_crm_result?: string
          p_error?: string
          p_id: string
          p_lock_token: string
          p_max_attempts?: number
          p_outcome: string
        }
        Returns: string
      }
      driving_session_result: {
        Args: { p_logout: boolean; p_token_hash: string }
        Returns: string
      }
      ecole_claim_sync: { Args: { p_ticket: string }; Returns: boolean }
      ecole_finish_sync: {
        Args: { p_snapshot: Json; p_ticket: string }
        Returns: boolean
      }
      exam_session_active: {
        Args: { p_result_id: string; p_token_hash: string }
        Returns: boolean
      }
      get_simulation_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      issue_alma_authorization: {
        Args: {
          p_approved_plan: Json
          p_cents: number
          p_contract: string
          p_expires_at: string
          p_offer: string
          p_payable_from: string
          p_registration: string
          p_schedule: string
          p_session: string
          p_signed_on: string
        }
        Returns: string
      }
      issue_alma_authorization_for_invoice: {
        Args: {
          p_approved_plan: Json
          p_cents: number
          p_contract: string
          p_expires_at: string
          p_facture_id: string
          p_offer: string
          p_payable_from: string
          p_registration: string
          p_schedule: string
          p_session: string
          p_signed_on: string
        }
        Returns: string
      }
      manage_exam_access: {
        Args: { p_result_id: string; p_revoke: boolean }
        Returns: string
      }
      open_exam_session: {
        Args: {
          p_birth_date: string
          p_code_hash: string
          p_dossier: string
          p_ip_hash: string
          p_token_hash: string
        }
        Returns: string
      }
      record_alma_pending_payment: {
        Args: { p_facture_id: string; p_hash: string; p_payment_id: string }
        Returns: boolean
      }
      request_exam_code: {
        Args: {
          p_birth_date: string
          p_code_hash: string
          p_dossier: string
          p_ip_hash: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
