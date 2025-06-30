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
          is_favorite: boolean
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
          is_favorite?: boolean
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
          is_favorite?: boolean
        }
      }
      user_share_history: {
        Row: {
          id: string
          user_id: string
          platform: string
          shared_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          platform: string
          shared_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          platform?: string
          shared_at?: string
          created_at?: string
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