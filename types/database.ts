export type Role = "admin" | "professeur" | "parent" | "etudiant";
export type SessionStatus = "planifiee" | "terminee" | "annulee";
export type ProgressType = "note" | "devoir" | "observation";
export type PaymentStatus = "paye" | "en_attente" | "en_retard";

export interface Database {
  public: {
    Tables: {
      tenants: {
        Row: { id: string; name: string; created_at: string };
        Insert: { id?: string; name: string; created_at?: string };
        Update: Partial<{ id: string; name: string; created_at: string }>;
      };
      profiles: {
        Row: {
          id: string;
          tenant_id: string;
          role: Role;
          full_name: string;
          phone: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          tenant_id: string;
          role: Role;
          full_name: string;
          phone?: string | null;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          role: Role;
          full_name: string;
          phone: string | null;
          created_at: string;
        }>;
      };
      parent_student_links: {
        Row: {
          id: string;
          tenant_id: string;
          parent_id: string;
          student_id: string;
          validated_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          parent_id: string;
          student_id: string;
          validated_by?: string | null;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          parent_id: string;
          student_id: string;
          validated_by: string | null;
          created_at: string;
        }>;
      };
      courses: {
        Row: {
          id: string;
          tenant_id: string;
          professor_id: string;
          subject: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          professor_id: string;
          subject: string;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          professor_id: string;
          subject: string;
          created_at: string;
        }>;
      };
      enrollments: {
        Row: {
          id: string;
          tenant_id: string;
          course_id: string;
          student_id: string;
        };
        Insert: { id?: string; tenant_id: string; course_id: string; student_id: string };
        Update: Partial<{
          id: string;
          tenant_id: string;
          course_id: string;
          student_id: string;
        }>;
      };
      sessions: {
        Row: {
          id: string;
          tenant_id: string;
          course_id: string;
          start_time: string;
          end_time: string;
          status: SessionStatus;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          course_id: string;
          start_time: string;
          end_time: string;
          status?: SessionStatus;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          course_id: string;
          start_time: string;
          end_time: string;
          status: SessionStatus;
        }>;
      };
      attendance: {
        Row: {
          id: string;
          tenant_id: string;
          session_id: string;
          student_id: string;
          present: boolean;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          session_id: string;
          student_id: string;
          present: boolean;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          session_id: string;
          student_id: string;
          present: boolean;
          recorded_by: string;
          created_at: string;
        }>;
      };
      progress_entries: {
        Row: {
          id: string;
          tenant_id: string;
          student_id: string;
          course_id: string;
          entry_type: ProgressType;
          score: number | null;
          max_score: number | null;
          comment: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          student_id: string;
          course_id: string;
          entry_type: ProgressType;
          score?: number | null;
          max_score?: number | null;
          comment?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          student_id: string;
          course_id: string;
          entry_type: ProgressType;
          score: number | null;
          max_score: number | null;
          comment: string | null;
          recorded_by: string;
          created_at: string;
        }>;
      };
      payments: {
        Row: {
          id: string;
          tenant_id: string;
          student_id: string;
          amount: number;
          period: string;
          status: PaymentStatus;
          marked_by: string | null;
          marked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          student_id: string;
          amount: number;
          period: string;
          status?: PaymentStatus;
          marked_by?: string | null;
          marked_at?: string | null;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          student_id: string;
          amount: number;
          period: string;
          status: PaymentStatus;
          marked_by: string | null;
          marked_at: string | null;
          created_at: string;
        }>;
      };
      documents: {
        Row: {
          id: string;
          tenant_id: string;
          course_id: string | null;
          uploaded_by: string;
          storage_path: string;
          file_type: string;
          visible_to: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          course_id?: string | null;
          uploaded_by: string;
          storage_path: string;
          file_type: string;
          visible_to?: string[];
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          course_id: string | null;
          uploaded_by: string;
          storage_path: string;
          file_type: string;
          visible_to: string[];
          created_at: string;
        }>;
      };
      messages: {
        Row: {
          id: string;
          tenant_id: string;
          sender_id: string;
          recipient_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          sender_id: string;
          recipient_id: string;
          content: string;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          sender_id: string;
          recipient_id: string;
          content: string;
          created_at: string;
        }>;
      };
      audit_logs: {
        Row: {
          id: string;
          tenant_id: string;
          actor_id: string | null;
          action: string;
          target_table: string | null;
          target_id: string | null;
          metadata: unknown | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          actor_id?: string | null;
          action: string;
          target_table?: string | null;
          target_id?: string | null;
          metadata?: unknown | null;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          tenant_id: string;
          actor_id: string | null;
          action: string;
          target_table: string | null;
          target_id: string | null;
          metadata: unknown | null;
          created_at: string;
        }>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
}
