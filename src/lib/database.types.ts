// Generated from the Supabase schema, then edited by hand to match
// supabase/migrations. Regenerate after schema changes with:
//   npx supabase gen types typescript --project-id <project-ref>

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.1';
  };
  public: {
    Tables: {
      admins: {
        Row: { user_id: string };
        Insert: { user_id: string };
        Update: { user_id?: string };
        Relationships: [
          {
            foreignKeyName: 'admins_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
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
          session_type: string | null;
          slot_id: string;
          status: Database['public']['Enums']['booking_status'];
          student_id: string;
          tutor_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          session_type?: string | null;
          slot_id: string;
          status?: Database['public']['Enums']['booking_status'];
          student_id: string;
          tutor_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          session_type?: string | null;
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
          bio: string | null;
          display_name: string | null;
          email: string | null;
          photo_path: string | null;
          id: string;
          notes: string | null;
          phone: string | null;
          preferred_session: string | null;
          role: Database['public']['Enums']['user_role'];
          session_types: string[];
          subjects: string[];
          video_link: string | null;
          meeting_address: string | null;
          timezone: string;
          tutor_request: string | null;
        };
        Insert: {
          age?: number | null;
          bio?: string | null;
          display_name?: string | null;
          email?: string | null;
          photo_path?: string | null;
          id: string;
          notes?: string | null;
          phone?: string | null;
          preferred_session?: string | null;
          role?: Database['public']['Enums']['user_role'];
          session_types?: string[];
          subjects?: string[];
          video_link?: string | null;
          meeting_address?: string | null;
          timezone: string;
          tutor_request?: string | null;
        };
        Update: {
          age?: number | null;
          bio?: string | null;
          display_name?: string | null;
          email?: string | null;
          photo_path?: string | null;
          id?: string;
          notes?: string | null;
          phone?: string | null;
          preferred_session?: string | null;
          role?: Database['public']['Enums']['user_role'];
          session_types?: string[];
          subjects?: string[];
          video_link?: string | null;
          meeting_address?: string | null;
          timezone?: string;
          tutor_request?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      book_slot: {
        Args: { p_slot_id: string; p_session_type?: string };
        Returns: {
          created_at: string;
          id: string;
          session_type: string | null;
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
      get_meeting_places: {
        Args: never;
        Returns: { booking_id: string; place: string | null }[];
      };
      get_tutors: {
        Args: never;
        Returns: { id: string; display_name: string | null; bio: string | null; subjects: string[]; photo_path: string | null; session_types: string[] }[];
      };
      get_tutor_requests: {
        Args: never;
        Returns: { id: string; display_name: string | null; email: string; phone: string | null; age: number | null; notes: string | null; tutor_request: string; created_at: string }[];
      };
      review_tutor_request: { Args: { p_user_id: string; p_approve: boolean }; Returns: string };
      withdraw_tutor_request: { Args: never; Returns: undefined };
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
