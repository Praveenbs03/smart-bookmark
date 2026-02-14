export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    tables: {
      bookmarks: {
        Row: {
          id: string
          user_id: string
          url: string
          title: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          url: string
          title: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          url?: string
          title?: string
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
