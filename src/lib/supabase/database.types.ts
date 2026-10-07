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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          actor_id: string | null
          agent_id: string | null
          created_at: string
          id: number
          payload: Json
        }
        Insert: {
          action: string
          actor_id?: string | null
          agent_id?: string | null
          created_at?: string
          id?: never
          payload?: Json
        }
        Update: {
          action?: string
          actor_id?: string | null
          agent_id?: string | null
          created_at?: string
          id?: never
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_skills: {
        Row: {
          agent_id: string
          created_at: string
          description: string
          id: string
          learn_via: string
          learned_at: string | null
          name: string
          skill_key: string
          source_url: string | null
          status: Database["public"]["Enums"]["skill_status"]
        }
        Insert: {
          agent_id: string
          created_at?: string
          description?: string
          id?: string
          learn_via?: string
          learned_at?: string | null
          name: string
          skill_key: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["skill_status"]
        }
        Update: {
          agent_id?: string
          created_at?: string
          description?: string
          id?: string
          learn_via?: string
          learned_at?: string | null
          name?: string
          skill_key?: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["skill_status"]
        }
        Relationships: [
          {
            foreignKeyName: "agent_skills_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_tasks: {
        Row: {
          agent_id: string
          created_at: string
          created_by: string | null
          detail: string
          due_at: string | null
          id: string
          project_id: string | null
          status: Database["public"]["Enums"]["task_status"]
          title: string
        }
        Insert: {
          agent_id: string
          created_at?: string
          created_by?: string | null
          detail?: string
          due_at?: string | null
          id?: string
          project_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          created_by?: string | null
          detail?: string
          due_at?: string | null
          id?: string
          project_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_tasks_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          created_at: string
          desk_slot: number
          id: string
          mascot_key: string
          name: string
          status: Database["public"]["Enums"]["agent_status"]
          title: string
        }
        Insert: {
          created_at?: string
          desk_slot: number
          id?: string
          mascot_key: string
          name: string
          status?: Database["public"]["Enums"]["agent_status"]
          title?: string
        }
        Update: {
          created_at?: string
          desk_slot?: number
          id?: string
          mascot_key?: string
          name?: string
          status?: Database["public"]["Enums"]["agent_status"]
          title?: string
        }
        Relationships: []
      }
      approvals: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision: Database["public"]["Enums"]["approval_decision"]
          id: string
          note: string
          requested_by: string | null
          task_id: string
        }
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database["public"]["Enums"]["approval_decision"]
          id?: string
          note?: string
          requested_by?: string | null
          task_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database["public"]["Enums"]["approval_decision"]
          id?: string
          note?: string
          requested_by?: string | null
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "agent_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      client_approval_requests: {
        Row: {
          body: string
          created_at: string
          id: string
          project_id: string
          responded_at: string | null
          responded_by: string | null
          response_note: string
          status: Database["public"]["Enums"]["client_approval_status"]
          title: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          project_id: string
          responded_at?: string | null
          responded_by?: string | null
          response_note?: string
          status?: Database["public"]["Enums"]["client_approval_status"]
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          project_id?: string
          responded_at?: string | null
          responded_by?: string | null
          response_note?: string
          status?: Database["public"]["Enums"]["client_approval_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_approval_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_approval_requests_responded_by_fkey"
            columns: ["responded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          delivered_at: string
          id: string
          project_id: string
          title: string
          url: string | null
        }
        Insert: {
          delivered_at?: string
          id?: string
          project_id: string
          title: string
          url?: string | null
        }
        Update: {
          delivered_at?: string
          id?: string
          project_id?: string
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_pages: {
        Row: {
          created_at: string
          id: string
          markdown: string
          run_id: string
          title: string
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          markdown?: string
          run_id: string
          title?: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          markdown?: string
          run_id?: string
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_pages_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "pipeline_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          need: string
          request_id: string
          service: string
          site: string
          source_page: string | null
          submission_id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
          need: string
          request_id: string
          service?: string
          site?: string
          source_page?: string | null
          submission_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          need?: string
          request_id?: string
          service?: string
          site?: string
          source_page?: string | null
          submission_id?: string
        }
        Relationships: []
      }
      memories: {
        Row: {
          agent_id: string
          content: string
          id: string
          key: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          agent_id: string
          content?: string
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          agent_id?: string
          content?: string
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "memories_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memories_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      pipeline_runs: {
        Row: {
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          lead_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["pipeline_status"]
        }
        Insert: {
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          lead_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["pipeline_status"]
        }
        Update: {
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          lead_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["pipeline_status"]
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_runs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_steps: {
        Row: {
          agent: Database["public"]["Enums"]["pipeline_agent"]
          error: string | null
          finished_at: string | null
          id: string
          output: Json
          run_id: string
          started_at: string
          status: Database["public"]["Enums"]["step_status"]
        }
        Insert: {
          agent: Database["public"]["Enums"]["pipeline_agent"]
          error?: string | null
          finished_at?: string | null
          id?: string
          output?: Json
          run_id: string
          started_at?: string
          status: Database["public"]["Enums"]["step_status"]
        }
        Update: {
          agent?: Database["public"]["Enums"]["pipeline_agent"]
          error?: string | null
          finished_at?: string | null
          id?: string
          output?: Json
          run_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["step_status"]
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_steps_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "pipeline_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          org_id: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string
          id: string
          org_id?: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          org_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          created_at: string
          id: string
          name: string
          org_id: string
          status: Database["public"]["Enums"]["project_status"]
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          org_id: string
          status?: Database["public"]["Enums"]["project_status"]
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          org_id?: string
          status?: Database["public"]["Enums"]["project_status"]
        }
        Relationships: [
          {
            foreignKeyName: "projects_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          agent_id: string
          body_md: string
          created_at: string
          created_by: string | null
          id: string
          task_id: string | null
          title: string
        }
        Insert: {
          agent_id: string
          body_md?: string
          created_at?: string
          created_by?: string | null
          id?: string
          task_id?: string | null
          title: string
        }
        Update: {
          agent_id?: string
          body_md?: string
          created_at?: string
          created_by?: string | null
          id?: string
          task_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "agent_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      app_org: { Args: never; Returns: string }
      app_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      create_lead_run: {
        Args: {
          p_email: string
          p_name: string
          p_need: string
          p_request_id: string
          p_service: string
          p_site: string
          p_source_page?: string
          p_submission_id: string
        }
        Returns: string
      }
      is_internal: { Args: never; Returns: boolean }
    }
    Enums: {
      agent_status:
        | "idle"
        | "working"
        | "waiting_approval"
        | "blocked"
        | "offline"
      approval_decision: "pending" | "approved" | "rejected"
      client_approval_status: "pending" | "approved" | "changes_requested"
      pipeline_agent: "intake" | "scout" | "analyst" | "builder"
      pipeline_status: "queued" | "running" | "succeeded" | "failed"
      project_status: "active" | "paused" | "completed"
      skill_status: "learning" | "learned"
      step_status: "running" | "succeeded" | "failed" | "skipped"
      task_status:
        | "todo"
        | "in_progress"
        | "waiting_approval"
        | "done"
        | "cancelled"
      user_role: "owner" | "team" | "client"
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
      agent_status: [
        "idle",
        "working",
        "waiting_approval",
        "blocked",
        "offline",
      ],
      approval_decision: ["pending", "approved", "rejected"],
      client_approval_status: ["pending", "approved", "changes_requested"],
      pipeline_agent: ["intake", "scout", "analyst", "builder"],
      pipeline_status: ["queued", "running", "succeeded", "failed"],
      project_status: ["active", "paused", "completed"],
      skill_status: ["learning", "learned"],
      step_status: ["running", "succeeded", "failed", "skipped"],
      task_status: [
        "todo",
        "in_progress",
        "waiting_approval",
        "done",
        "cancelled",
      ],
      user_role: ["owner", "team", "client"],
    },
  },
} as const
