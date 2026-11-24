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
      ajan_isleri: {
        Row: {
          ajan: string
          calisma_zamani: string
          created_at: string
          deneme: number
          durum: string
          finished_at: string | null
          girdi: Json
          hata: string | null
          id: string
          maliyet_usd: number
          sonuc: Json | null
          started_at: string | null
          tur: string
        }
        Insert: {
          ajan: string
          calisma_zamani?: string
          created_at?: string
          deneme?: number
          durum?: string
          finished_at?: string | null
          girdi?: Json
          hata?: string | null
          id?: string
          maliyet_usd?: number
          sonuc?: Json | null
          started_at?: string | null
          tur: string
        }
        Update: {
          ajan?: string
          calisma_zamani?: string
          created_at?: string
          deneme?: number
          durum?: string
          finished_at?: string | null
          girdi?: Json
          hata?: string | null
          id?: string
          maliyet_usd?: number
          sonuc?: Json | null
          started_at?: string | null
          tur?: string
        }
        Relationships: [
          {
            foreignKeyName: "ajan_isleri_ajan_fkey"
            columns: ["ajan"]
            isOneToOne: false
            referencedRelation: "ajanlar"
            referencedColumns: ["anahtar"]
          },
        ]
      }
      ajanlar: {
        Row: {
          aciklama: string
          ad: string
          aktif: boolean
          anahtar: string
          created_at: string
          son_planlama: string | null
          zamanlama: string | null
        }
        Insert: {
          aciklama?: string
          ad: string
          aktif?: boolean
          anahtar: string
          created_at?: string
          son_planlama?: string | null
          zamanlama?: string | null
        }
        Update: {
          aciklama?: string
          ad?: string
          aktif?: boolean
          anahtar?: string
          created_at?: string
          son_planlama?: string | null
          zamanlama?: string | null
        }
        Relationships: []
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
      hafiza: {
        Row: {
          created_at: string
          durum: string
          gomme: string | null
          icerik: string
          id: string
          kaynak_onay: string | null
          konu: string
          lead_id: string | null
          tur: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          durum?: string
          gomme?: string | null
          icerik: string
          id?: string
          kaynak_onay?: string | null
          konu: string
          lead_id?: string | null
          tur: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          durum?: string
          gomme?: string | null
          icerik?: string
          id?: string
          kaynak_onay?: string | null
          konu?: string
          lead_id?: string | null
          tur?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hafiza_kaynak_onay_fkey"
            columns: ["kaynak_onay"]
            isOneToOne: false
            referencedRelation: "onaylar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hafiza_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      harcama: {
        Row: {
          ajan: string
          created_at: string
          gun: string
          id: string
          is_id: string | null
          kalem: string
          tutar_usd: number
        }
        Insert: {
          ajan: string
          created_at?: string
          gun?: string
          id?: string
          is_id?: string | null
          kalem: string
          tutar_usd: number
        }
        Update: {
          ajan?: string
          created_at?: string
          gun?: string
          id?: string
          is_id?: string | null
          kalem?: string
          tutar_usd?: number
        }
        Relationships: [
          {
            foreignKeyName: "harcama_ajan_fkey"
            columns: ["ajan"]
            isOneToOne: false
            referencedRelation: "ajanlar"
            referencedColumns: ["anahtar"]
          },
          {
            foreignKeyName: "harcama_is_id_fkey"
            columns: ["is_id"]
            isOneToOne: false
            referencedRelation: "ajan_isleri"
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
          phone: string | null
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
          phone?: string | null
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
          phone?: string | null
          request_id?: string
          service?: string
          site?: string
          source_page?: string | null
          submission_id?: string
        }
        Relationships: []
      }
      merkez_nabiz: {
        Row: {
          butce_usd: number
          id: number
          zaman: string | null
        }
        Insert: {
          butce_usd?: number
          id?: number
          zaman?: string | null
        }
        Update: {
          butce_usd?: number
          id?: number
          zaman?: string | null
        }
        Relationships: []
      }
      musteri_projeleri: {
        Row: {
          ad: string
          anahtar: string
          arastirma_promptu: string
          created_at: string
          olcutler: Json
          sira: number
          teklif: string
        }
        Insert: {
          ad: string
          anahtar: string
          arastirma_promptu?: string
          created_at?: string
          olcutler?: Json
          sira?: number
          teklif: string
        }
        Update: {
          ad?: string
          anahtar?: string
          arastirma_promptu?: string
          created_at?: string
          olcutler?: Json
          sira?: number
          teklif?: string
        }
        Relationships: []
      }
      onaylar: {
        Row: {
          ajan: string
          baslik: string
          created_at: string
          durum: string
          duzeltilmis: Json | null
          icerik: Json
          id: string
          karar_zamani: string | null
          lead_id: string | null
          sahip_notu: string | null
          tur: string
        }
        Insert: {
          ajan: string
          baslik: string
          created_at?: string
          durum?: string
          duzeltilmis?: Json | null
          icerik: Json
          id?: string
          karar_zamani?: string | null
          lead_id?: string | null
          sahip_notu?: string | null
          tur: string
        }
        Update: {
          ajan?: string
          baslik?: string
          created_at?: string
          durum?: string
          duzeltilmis?: Json | null
          icerik?: Json
          id?: string
          karar_zamani?: string | null
          lead_id?: string | null
          sahip_notu?: string | null
          tur?: string
        }
        Relationships: [
          {
            foreignKeyName: "onaylar_ajan_fkey"
            columns: ["ajan"]
            isOneToOne: false
            referencedRelation: "ajanlar"
            referencedColumns: ["anahtar"]
          },
          {
            foreignKeyName: "onaylar_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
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
      outbound_leads: {
        Row: {
          ad_soyad: string
          alan_adi: string | null
          arama_id: string | null
          created_at: string
          durum: string
          durum_notu: string | null
          eposta: string | null
          eposta_dogrulama: string | null
          eposta_turu: string | null
          firma_ozeti: string | null
          id: string
          kaynak_servisler: string[]
          kaynaklar: Json
          linkedin: string | null
          proje: string | null
          puan: number
          puan_detay: Json
          satis_gerekcesi: string | null
          sehir: string | null
          sirket: string
          tespit_ihtiyac: string | null
          unvan: string | null
          updated_at: string
          web_arastirma: string
          web_sitesi: string | null
        }
        Insert: {
          ad_soyad: string
          alan_adi?: string | null
          arama_id?: string | null
          created_at?: string
          durum?: string
          durum_notu?: string | null
          eposta?: string | null
          eposta_dogrulama?: string | null
          eposta_turu?: string | null
          firma_ozeti?: string | null
          id?: string
          kaynak_servisler?: string[]
          kaynaklar?: Json
          linkedin?: string | null
          proje?: string | null
          puan: number
          puan_detay?: Json
          satis_gerekcesi?: string | null
          sehir?: string | null
          sirket: string
          tespit_ihtiyac?: string | null
          unvan?: string | null
          updated_at?: string
          web_arastirma?: string
          web_sitesi?: string | null
        }
        Update: {
          ad_soyad?: string
          alan_adi?: string | null
          arama_id?: string | null
          created_at?: string
          durum?: string
          durum_notu?: string | null
          eposta?: string | null
          eposta_dogrulama?: string | null
          eposta_turu?: string | null
          firma_ozeti?: string | null
          id?: string
          kaynak_servisler?: string[]
          kaynaklar?: Json
          linkedin?: string | null
          proje?: string | null
          puan?: number
          puan_detay?: Json
          satis_gerekcesi?: string | null
          sehir?: string | null
          sirket?: string
          tespit_ihtiyac?: string | null
          unvan?: string | null
          updated_at?: string
          web_arastirma?: string
          web_sitesi?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outbound_leads_arama_id_fkey"
            columns: ["arama_id"]
            isOneToOne: false
            referencedRelation: "outbound_searches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outbound_leads_proje_fkey"
            columns: ["proje"]
            isOneToOne: false
            referencedRelation: "musteri_projeleri"
            referencedColumns: ["anahtar"]
          },
        ]
      }
      outbound_mails: {
        Row: {
          benzerlik_engeli: string | null
          cikis_jeton_ozeti: string | null
          created_at: string
          durum: string
          gmail_id: string | null
          gmail_thread_id: string | null
          gonderim_denemesi: string | null
          gonderim_zamani: string | null
          id: string
          konu: string
          lead_id: string
          message_id: string | null
          metin: string
          onay_zamani: string | null
          tur: string
          updated_at: string
        }
        Insert: {
          benzerlik_engeli?: string | null
          cikis_jeton_ozeti?: string | null
          created_at?: string
          durum?: string
          gmail_id?: string | null
          gmail_thread_id?: string | null
          gonderim_denemesi?: string | null
          gonderim_zamani?: string | null
          id?: string
          konu: string
          lead_id: string
          message_id?: string | null
          metin: string
          onay_zamani?: string | null
          tur: string
          updated_at?: string
        }
        Update: {
          benzerlik_engeli?: string | null
          cikis_jeton_ozeti?: string | null
          created_at?: string
          durum?: string
          gmail_id?: string | null
          gmail_thread_id?: string | null
          gonderim_denemesi?: string | null
          gonderim_zamani?: string | null
          id?: string
          konu?: string
          lead_id?: string
          message_id?: string | null
          metin?: string
          onay_zamani?: string | null
          tur?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outbound_mails_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "outbound_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      outbound_scanned_domains: {
        Row: {
          alan_adi: string
          created_at: string
          sonuc: string
        }
        Insert: {
          alan_adi: string
          created_at?: string
          sonuc: string
        }
        Update: {
          alan_adi?: string
          created_at?: string
          sonuc?: string
        }
        Relationships: []
      }
      outbound_searches: {
        Row: {
          adet: number
          apify_run_id: string | null
          aday_sayisi: number
          created_at: string
          durum: string
          eklenen: number
          elenen: Json
          finished_at: string | null
          hata: string | null
          id: string
          islenen: number
          kullanim: Json
          sehir: string
          sektor: string
        }
        Insert: {
          adet: number
          apify_run_id?: string | null
          aday_sayisi?: number
          created_at?: string
          durum?: string
          eklenen?: number
          elenen?: Json
          finished_at?: string | null
          hata?: string | null
          id?: string
          islenen?: number
          kullanim?: Json
          sehir: string
          sektor: string
        }
        Update: {
          adet?: number
          apify_run_id?: string | null
          aday_sayisi?: number
          created_at?: string
          durum?: string
          eklenen?: number
          elenen?: Json
          finished_at?: string | null
          hata?: string | null
          id?: string
          islenen?: number
          kullanim?: Json
          sehir?: string
          sektor?: string
        }
        Relationships: []
      }
      outbound_settings: {
        Row: {
          beklet_esigi: number
          cevap_kontrol_zamani: string | null
          gunluk_sinir: number
          id: number
          servis_zamani: string | null
          servisler: Json
          taslak_esigi: number
        }
        Insert: {
          beklet_esigi?: number
          cevap_kontrol_zamani?: string | null
          gunluk_sinir?: number
          id?: number
          servis_zamani?: string | null
          servisler?: Json
          taslak_esigi?: number
        }
        Update: {
          beklet_esigi?: number
          cevap_kontrol_zamani?: string | null
          gunluk_sinir?: number
          id?: number
          servis_zamani?: string | null
          servisler?: Json
          taslak_esigi?: number
        }
        Relationships: []
      }
      outbound_suppressions: {
        Row: {
          created_at: string
          eposta: string
          neden: string
        }
        Insert: {
          created_at?: string
          eposta: string
          neden: string
        }
        Update: {
          created_at?: string
          eposta?: string
          neden?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ajan_is_al: {
        Args: never
        Returns: {
          ajan: string
          calisma_zamani: string
          created_at: string
          deneme: number
          durum: string
          finished_at: string | null
          girdi: Json
          hata: string | null
          id: string
          maliyet_usd: number
          sonuc: Json | null
          started_at: string | null
          tur: string
        }[]
        SetofOptions: {
          from: "*"
          to: "ajan_isleri"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      app_org: { Args: never; Returns: string }
      app_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      ay_harcamalari: {
        Args: never
        Returns: {
          ajan: string
          kalem: string
          toplam: number
        }[]
      }
      create_lead_run: {
        Args: {
          p_email: string
          p_name: string
          p_need: string
          p_phone?: string
          p_request_id: string
          p_service: string
          p_site: string
          p_source_page?: string
          p_submission_id: string
        }
        Returns: string
      }
      hafiza_duzelt: {
        Args: { p_icerik: string; p_id: string; p_konu: string }
        Returns: boolean
      }
      harcama_ekle: {
        Args: {
          p_ajan: string
          p_is?: string
          p_kalem: string
          p_tutar: number
        }
        Returns: undefined
      }
      is_internal: { Args: never; Returns: boolean }
      onay_karar: {
        Args: {
          p_duzeltilmis?: Json
          p_id: string
          p_karar: string
          p_not?: string
        }
        Returns: string
      }
      outbound_arama_say: {
        Args: { p_arama: string; p_kullanim?: Json; p_sonuc: string }
        Returns: undefined
      }
      outbound_cikis: { Args: { p_ozet: string }; Returns: string }
      outbound_isaretle: {
        Args: { p_durum: string; p_lead: string }
        Returns: string
      }
      outbound_onayla: { Args: { p_ids: string[] }; Returns: number }
    }
    Enums: {
      client_approval_status: "pending" | "approved" | "changes_requested"
      pipeline_agent: "intake" | "scout" | "analyst" | "builder"
      pipeline_status: "queued" | "running" | "succeeded" | "failed"
      project_status: "active" | "paused" | "completed"
      step_status: "running" | "succeeded" | "failed" | "skipped"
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
      client_approval_status: ["pending", "approved", "changes_requested"],
      pipeline_agent: ["intake", "scout", "analyst", "builder"],
      pipeline_status: ["queued", "running", "succeeded", "failed"],
      project_status: ["active", "paused", "completed"],
      step_status: ["running", "succeeded", "failed", "skipped"],
      user_role: ["owner", "team", "client"],
    },
  },
} as const
