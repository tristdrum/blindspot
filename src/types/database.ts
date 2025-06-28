export interface Database {
  public: {
    Tables: {
      feedback: {
        Row: {
          id: string
          user_id: string
          content: string
          is_ai_rewritten: boolean
          deliver_at: string
          is_read: boolean
          deleted_at: string | null
          archived_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          content: string
          is_ai_rewritten?: boolean
          deliver_at?: string
          is_read?: boolean
          deleted_at?: string | null
          archived_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          content?: string
          is_ai_rewritten?: boolean
          deliver_at?: string
          is_read?: boolean
          deleted_at?: string | null
          archived_at?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}

export type Feedback = Database['public']['Tables']['feedback']['Row']