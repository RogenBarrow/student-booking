// Generated from the Supabase schema, with delete_slot added and session_type
// removed to match supabase/migrations. Regenerate after schema changes with:
//   npx supabase gen types typescript --project-id <project-ref>

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.1';
  };
  public: {
    Tables: {
      availability_slots: {
        Row: {
          end_time: string;
          id: string;
          start_time: string;
          status: Database['public']['Enums']['slot_status'];
          tutor_id: string;
        };
        Insert: {
          end_time: string;
          id?: string;
          start_time: string;
          status?: Database['public']['Enums']['slot_status'];
          tutor_id: string;
        };
        Update: {
          end_time?: string;
          id?: string;
          start_time?: string;
          status?: Database['public']['Enums']['slot_status'];
          tutor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'availability_slots_tutor_id_fkey';
            columns: ['tutor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      bookings: {
        Row: {
          created_at: string;
          id: string;
          slot_id: string;
          status: Database['public']['Enums']['booking_status'];
          student_id: string;
          tutor_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          slot_id: string;
          status?: Database['public']['Enums']['booking_status'];
          student_id: string;
          tutor_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          slot_id?: string;
          status?: Database['public']['Enums']['booking_status'];
          student_id?: string;
          tutor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bookings_slot_id_fkey';
            columns: ['slot_id'];
            isOneToOne: false;
            referencedRelation: 'availability_slots';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_tutor_id_fkey';
            columns: ['tutor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      profiles: {
        Row: {
          age: number | null;
          display_name: string | null;
          email: string | null;
          id: string;
          notes: string | null;
          phone: string | null;
          preferred_session: string | null;
          role: Database['public']['Enums']['user_role'];
          timezone: string;
        };
        Insert: {
          age?: number | null;
          display_name?: string | null;
          email?: string | null;
          id: string;
          notes?: string | null;
          phone?: string | null;
          preferred_session?: string | null;
          role?: Database['public']['Enums']['user_role'];
          timezone: string;
        };
        Update: {
          age?: number | null;
          display_name?: string | null;
          email?: string | null;
          id?: string;
          notes?: string | null;
          phone?: string | null;
          preferred_session?: string | null;
          role?: Database['public']['Enums']['user_role'];
          timezone?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      book_slot: {
        Args: { p_slot_id: string };
        Returns: {
          created_at: string;
          id: string;
          slot_id: string;
          status: Database['public']['Enums']['booking_status'];
          student_id: string;
          tutor_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'bookings';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancel_booking: { Args: { p_booking_id: string }; Returns: undefined };
      delete_slot: { Args: { p_slot_id: string }; Returns: undefined };
    };
    Enums: {
      booking_status: 'booked' | 'cancelled';
      slot_status: 'open' | 'closed';
      user_role: 'student' | 'tutor';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
