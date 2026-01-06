export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// Team role enum
export type TeamRole = "owner" | "admin" | "editor" | "viewer";

// Member status enum
export type MemberStatus = "pending" | "active";

// Activity types enum
export type ActivityType =
  | "project_created"
  | "file_uploaded"
  | "file_deleted"
  | "annotation_added"
  | "annotation_replied"
  | "annotation_status_changed"
  | "project_shared"
  | "client_viewed";

// API key permission types
export type ApiKeyPermission = "read" | "write" | "admin";

// File category enums
export type DefaultFileCategory = "contract" | "brief" | "guideline" | "legal" | "reference" | "other";
export type AdminFileCategory = "contract" | "brief" | "guideline" | "legal" | "reference" | "deliverable" | "invoice" | "other";
export type AdminFileType = "pdf" | "image" | "document" | "spreadsheet" | "other";

// Validation status for spaces
export type ValidationStatus = "pending" | "validated" | "rejected";

// Webhook event types
export type WebhookEventType =
  | "project.created"
  | "project.updated"
  | "project.deleted"
  | "file.uploaded"
  | "file.status_changed"
  | "file.deleted"
  | "annotation.created"
  | "annotation.resolved"
  | "client.created";

export interface Database {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          logo_url: string | null;
          brand_color: string | null;
          plan: "free" | "solo" | "team";
          subdomain: string | null;
          custom_domain: string | null;
          domain_verified: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          logo_url?: string | null;
          brand_color?: string | null;
          plan?: "free" | "solo" | "team";
          subdomain?: string | null;
          custom_domain?: string | null;
          domain_verified?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          logo_url?: string | null;
          brand_color?: string | null;
          plan?: "free" | "solo" | "team";
          subdomain?: string | null;
          custom_domain?: string | null;
          domain_verified?: boolean;
          created_at?: string;
        };
      };
      clients: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          email: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          email?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          email?: string | null;
          created_at?: string;
        };
      };
      projects: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          client_id: string | null;
          client_name: string | null;
          client_email: string | null;
          share_token: string;
          share_password: string | null;
          notify_client_on_upload: boolean;
          reminder_sent_at: string | null;
          status: "active" | "archived";
          deadline_at: string | null;
          started_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          client_id?: string | null;
          client_name?: string | null;
          client_email?: string | null;
          share_token?: string;
          share_password?: string | null;
          notify_client_on_upload?: boolean;
          reminder_sent_at?: string | null;
          status?: "active" | "archived";
          deadline_at?: string | null;
          started_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          client_id?: string | null;
          client_name?: string | null;
          client_email?: string | null;
          share_token?: string;
          share_password?: string | null;
          notify_client_on_upload?: boolean;
          reminder_sent_at?: string | null;
          status?: "active" | "archived";
          deadline_at?: string | null;
          started_at?: string | null;
          created_at?: string;
        };
      };
      files: {
        Row: {
          id: string;
          project_id: string;
          title: string;
          type: "image" | "video" | "pdf";
          url: string;
          thumbnail_url: string | null;
          version: number;
          parent_file_id: string | null;
          current_version_id: string | null;
          size: number | null;
          status: "draft" | "review" | "approved" | "rejected";
          duration: number | null;
          page_count: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          title: string;
          type: "image" | "video" | "pdf";
          url: string;
          thumbnail_url?: string | null;
          version?: number;
          parent_file_id?: string | null;
          current_version_id?: string | null;
          size?: number | null;
          status?: "draft" | "review" | "approved" | "rejected";
          duration?: number | null;
          page_count?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          title?: string;
          type?: "image" | "video" | "pdf";
          url?: string;
          thumbnail_url?: string | null;
          version?: number;
          parent_file_id?: string | null;
          current_version_id?: string | null;
          size?: number | null;
          status?: "draft" | "review" | "approved" | "rejected";
          duration?: number | null;
          page_count?: number | null;
          created_at?: string;
        };
      };
      file_versions: {
        Row: {
          id: string;
          file_id: string;
          version_number: number;
          url: string;
          size: number | null;
          uploaded_by: string | null;
          changelog: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          file_id: string;
          version_number?: number;
          url: string;
          size?: number | null;
          uploaded_by?: string | null;
          changelog?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          file_id?: string;
          version_number?: number;
          url?: string;
          size?: number | null;
          uploaded_by?: string | null;
          changelog?: string | null;
          created_at?: string;
        };
      };
      annotations: {
        Row: {
          id: string;
          file_id: string;
          user_id: string | null;
          author_name: string;
          x_percent: number;
          y_percent: number;
          timestamp: number | null;
          page_number: number | null;
          comment: string;
          resolved: boolean;
          parent_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          file_id: string;
          user_id?: string | null;
          author_name: string;
          x_percent: number;
          y_percent: number;
          timestamp?: number | null;
          page_number?: number | null;
          comment: string;
          resolved?: boolean;
          parent_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          file_id?: string;
          user_id?: string | null;
          author_name?: string;
          x_percent?: number;
          y_percent?: number;
          timestamp?: number | null;
          page_number?: number | null;
          comment?: string;
          resolved?: boolean;
          parent_id?: string | null;
          created_at?: string;
        };
      };
      annotation_replies: {
        Row: {
          id: string;
          annotation_id: string;
          content: string;
          author_name: string;
          author_email: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          annotation_id: string;
          content: string;
          author_name: string;
          author_email?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          annotation_id?: string;
          content?: string;
          author_name?: string;
          author_email?: string | null;
          created_at?: string;
        };
      };
      page_views: {
        Row: {
          id: string;
          workspace_id: string;
          project_id: string;
          file_id: string | null;
          viewer_ip_hash: string;
          user_agent: string | null;
          country: string | null;
          referrer: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          project_id: string;
          file_id?: string | null;
          viewer_ip_hash: string;
          user_agent?: string | null;
          country?: string | null;
          referrer?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          project_id?: string;
          file_id?: string | null;
          viewer_ip_hash?: string;
          user_agent?: string | null;
          country?: string | null;
          referrer?: string | null;
          created_at?: string;
        };
      };
      analytics_daily: {
        Row: {
          id: string;
          workspace_id: string;
          project_id: string | null;
          date: string;
          views: number;
          unique_visitors: number;
          annotations: number;
          files_uploaded: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          project_id?: string | null;
          date: string;
          views?: number;
          unique_visitors?: number;
          annotations?: number;
          files_uploaded?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          project_id?: string | null;
          date?: string;
          views?: number;
          unique_visitors?: number;
          annotations?: number;
          files_uploaded?: number;
          created_at?: string;
        };
      };
      team_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string | null;
          email: string;
          role: TeamRole;
          status: MemberStatus;
          invited_by: string | null;
          invited_at: string;
          joined_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          user_id?: string | null;
          email: string;
          role?: TeamRole;
          status?: MemberStatus;
          invited_by?: string | null;
          invited_at?: string;
          joined_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          user_id?: string | null;
          email?: string;
          role?: TeamRole;
          status?: MemberStatus;
          invited_by?: string | null;
          invited_at?: string;
          joined_at?: string | null;
        };
      };
      team_invitations: {
        Row: {
          id: string;
          workspace_id: string;
          email: string;
          role: TeamRole;
          token: string;
          message: string | null;
          expires_at: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          email: string;
          role?: TeamRole;
          token?: string;
          message?: string | null;
          expires_at?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          email?: string;
          role?: TeamRole;
          token?: string;
          message?: string | null;
          expires_at?: string;
          created_by?: string | null;
          created_at?: string;
        };
      };
      activities: {
        Row: {
          id: string;
          workspace_id: string;
          project_id: string;
          file_id: string | null;
          type: ActivityType;
          actor_name: string;
          actor_email: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          project_id: string;
          file_id?: string | null;
          type: ActivityType;
          actor_name: string;
          actor_email?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          project_id?: string;
          file_id?: string | null;
          type?: ActivityType;
          actor_name?: string;
          actor_email?: string | null;
          metadata?: Json;
          created_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          type: NotificationType;
          title: string;
          message: string;
          data: Json;
          read: boolean;
          email_sent: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          user_id: string;
          type: NotificationType;
          title: string;
          message: string;
          data?: Json;
          read?: boolean;
          email_sent?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          user_id?: string;
          type?: NotificationType;
          title?: string;
          message?: string;
          data?: Json;
          read?: boolean;
          email_sent?: boolean;
          created_at?: string;
        };
      };
      notification_preferences: {
        Row: {
          id: string;
          user_id: string;
          email_on_new_annotation: boolean;
          email_on_reply: boolean;
          email_on_file_upload: boolean;
          email_on_status_change: boolean;
          email_on_team_invite: boolean;
          email_on_mention: boolean;
          email_digest: EmailDigestType;
          weekly_digest_day: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          email_on_new_annotation?: boolean;
          email_on_reply?: boolean;
          email_on_file_upload?: boolean;
          email_on_status_change?: boolean;
          email_on_team_invite?: boolean;
          email_on_mention?: boolean;
          email_digest?: EmailDigestType;
          weekly_digest_day?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          email_on_new_annotation?: boolean;
          email_on_reply?: boolean;
          email_on_file_upload?: boolean;
          email_on_status_change?: boolean;
          email_on_team_invite?: boolean;
          email_on_mention?: boolean;
          email_digest?: EmailDigestType;
          weekly_digest_day?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      integrations: {
        Row: {
          id: string;
          workspace_id: string;
          type: IntegrationType;
          webhook_url: string;
          channel_name: string | null;
          enabled: boolean;
          events: IntegrationEventType[];
          last_notification_at: string | null;
          last_error: string | null;
          error_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          type: IntegrationType;
          webhook_url: string;
          channel_name?: string | null;
          enabled?: boolean;
          events?: IntegrationEventType[];
          last_notification_at?: string | null;
          last_error?: string | null;
          error_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          type?: IntegrationType;
          webhook_url?: string;
          channel_name?: string | null;
          enabled?: boolean;
          events?: IntegrationEventType[];
          last_notification_at?: string | null;
          last_error?: string | null;
          error_count?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      webhook_logs: {
        Row: {
          id: string;
          integration_id: string;
          event_type: string;
          payload: Json | null;
          status: "success" | "failed" | "pending";
          response_code: number | null;
          error_message: string | null;
          retry_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          integration_id: string;
          event_type: string;
          payload?: Json | null;
          status: "success" | "failed" | "pending";
          response_code?: number | null;
          error_message?: string | null;
          retry_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          integration_id?: string;
          event_type?: string;
          payload?: Json | null;
          status?: "success" | "failed" | "pending";
          response_code?: number | null;
          error_message?: string | null;
          retry_count?: number;
          created_at?: string;
        };
      };
      client_sessions: {
        Row: {
          id: string;
          project_id: string;
          session_token: string;
          client_name: string | null;
          client_ip_hash: string | null;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          session_token: string;
          client_name?: string | null;
          client_ip_hash?: string | null;
          expires_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          session_token?: string;
          client_name?: string | null;
          client_ip_hash?: string | null;
          expires_at?: string;
          created_at?: string;
        };
      };
      file_approvals: {
        Row: {
          id: string;
          file_id: string;
          project_id: string;
          action: "approved" | "rejected" | "pending";
          client_name: string;
          feedback: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          file_id: string;
          project_id: string;
          action: "approved" | "rejected" | "pending";
          client_name: string;
          feedback?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          file_id?: string;
          project_id?: string;
          action?: "approved" | "rejected" | "pending";
          client_name?: string;
          feedback?: string | null;
          created_at?: string;
        };
      };
      api_keys: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          description: string | null;
          key_hash: string;
          key_prefix: string;
          permissions: ApiKeyPermission[];
          last_used_at: string | null;
          expires_at: string | null;
          created_by: string | null;
          created_at: string;
          revoked_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          description?: string | null;
          key_hash: string;
          key_prefix: string;
          permissions?: ApiKeyPermission[];
          last_used_at?: string | null;
          expires_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          revoked_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          description?: string | null;
          key_hash?: string;
          key_prefix?: string;
          permissions?: ApiKeyPermission[];
          last_used_at?: string | null;
          expires_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          revoked_at?: string | null;
        };
      };
      webhook_endpoints: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          url: string;
          secret: string;
          events: string[];
          enabled: boolean;
          last_triggered_at: string | null;
          last_response_code: number | null;
          last_error: string | null;
          failure_count: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          url: string;
          secret: string;
          events?: string[];
          enabled?: boolean;
          last_triggered_at?: string | null;
          last_response_code?: number | null;
          last_error?: string | null;
          failure_count?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          url?: string;
          secret?: string;
          events?: string[];
          enabled?: boolean;
          last_triggered_at?: string | null;
          last_response_code?: number | null;
          last_error?: string | null;
          failure_count?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      api_webhook_logs: {
        Row: {
          id: string;
          webhook_endpoint_id: string;
          event_type: string;
          payload: Json;
          status: "pending" | "success" | "failed";
          response_code: number | null;
          response_body: string | null;
          error_message: string | null;
          retry_count: number;
          next_retry_at: string | null;
          delivered_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          webhook_endpoint_id: string;
          event_type: string;
          payload: Json;
          status: "pending" | "success" | "failed";
          response_code?: number | null;
          response_body?: string | null;
          error_message?: string | null;
          retry_count?: number;
          next_retry_at?: string | null;
          delivered_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          webhook_endpoint_id?: string;
          event_type?: string;
          payload?: Json;
          status?: "pending" | "success" | "failed";
          response_code?: number | null;
          response_body?: string | null;
          error_message?: string | null;
          retry_count?: number;
          next_retry_at?: string | null;
          delivered_at?: string | null;
          created_at?: string;
        };
      };
      figma_integrations: {
        Row: {
          id: string;
          workspace_id: string;
          figma_user_id: string;
          figma_email: string | null;
          figma_handle: string | null;
          figma_avatar_url: string | null;
          access_token_encrypted: string | null;
          refresh_token_encrypted: string | null;
          token_expires_at: string | null;
          connected: boolean;
          last_synced_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          figma_user_id: string;
          figma_email?: string | null;
          figma_handle?: string | null;
          figma_avatar_url?: string | null;
          access_token_encrypted?: string | null;
          refresh_token_encrypted?: string | null;
          token_expires_at?: string | null;
          connected?: boolean;
          last_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          figma_user_id?: string;
          figma_email?: string | null;
          figma_handle?: string | null;
          figma_avatar_url?: string | null;
          access_token_encrypted?: string | null;
          refresh_token_encrypted?: string | null;
          token_expires_at?: string | null;
          connected?: boolean;
          last_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      figma_imports: {
        Row: {
          id: string;
          file_id: string;
          figma_file_key: string;
          figma_file_name: string;
          figma_node_id: string;
          figma_node_name: string;
          figma_url: string;
          import_scale: number;
          import_format: string;
          last_synced_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          file_id: string;
          figma_file_key: string;
          figma_file_name: string;
          figma_node_id: string;
          figma_node_name: string;
          figma_url: string;
          import_scale?: number;
          import_format?: string;
          last_synced_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          file_id?: string;
          figma_file_key?: string;
          figma_file_name?: string;
          figma_node_id?: string;
          figma_node_name?: string;
          figma_url?: string;
          import_scale?: number;
          import_format?: string;
          last_synced_at?: string;
          created_at?: string;
        };
      };
      workspace_default_files: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          description: string | null;
          file_url: string;
          file_type: AdminFileType;
          category: DefaultFileCategory;
          auto_include: boolean;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          description?: string | null;
          file_url: string;
          file_type?: AdminFileType;
          category?: DefaultFileCategory;
          auto_include?: boolean;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          description?: string | null;
          file_url?: string;
          file_type?: AdminFileType;
          category?: DefaultFileCategory;
          auto_include?: boolean;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      project_admin_files: {
        Row: {
          id: string;
          project_id: string;
          workspace_default_file_id: string | null;
          name: string;
          description: string | null;
          file_url: string;
          file_type: AdminFileType;
          category: AdminFileCategory;
          client_visible: boolean;
          signed_at: string | null;
          signed_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          workspace_default_file_id?: string | null;
          name: string;
          description?: string | null;
          file_url: string;
          file_type?: AdminFileType;
          category?: AdminFileCategory;
          client_visible?: boolean;
          signed_at?: string | null;
          signed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          workspace_default_file_id?: string | null;
          name?: string;
          description?: string | null;
          file_url?: string;
          file_type?: AdminFileType;
          category?: AdminFileCategory;
          client_visible?: boolean;
          signed_at?: string | null;
          signed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      file_downloads: {
        Row: {
          id: string;
          file_id: string;
          project_id: string;
          downloader_name: string | null;
          downloader_email: string | null;
          downloader_ip_hash: string | null;
          user_agent: string | null;
          downloaded_at: string;
        };
        Insert: {
          id?: string;
          file_id: string;
          project_id: string;
          downloader_name?: string | null;
          downloader_email?: string | null;
          downloader_ip_hash?: string | null;
          user_agent?: string | null;
          downloaded_at?: string;
        };
        Update: {
          id?: string;
          file_id?: string;
          project_id?: string;
          downloader_name?: string | null;
          downloader_email?: string | null;
          downloader_ip_hash?: string | null;
          user_agent?: string | null;
          downloaded_at?: string;
        };
      };
      project_messages: {
        Row: {
          id: string;
          project_id: string;
          user_id: string | null;
          author_name: string;
          author_email: string | null;
          author_avatar_url: string | null;
          is_client: boolean;
          content: string;
          attachments: Json;
          reply_to_id: string | null;
          edited_at: string | null;
          deleted_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          user_id?: string | null;
          author_name: string;
          author_email?: string | null;
          author_avatar_url?: string | null;
          is_client?: boolean;
          content: string;
          attachments?: Json;
          reply_to_id?: string | null;
          edited_at?: string | null;
          deleted_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          user_id?: string | null;
          author_name?: string;
          author_email?: string | null;
          author_avatar_url?: string | null;
          is_client?: boolean;
          content?: string;
          attachments?: Json;
          reply_to_id?: string | null;
          edited_at?: string | null;
          deleted_at?: string | null;
          created_at?: string;
        };
      };
      message_read_status: {
        Row: {
          id: string;
          message_id: string;
          user_id: string | null;
          reader_email: string | null;
          read_at: string;
        };
        Insert: {
          id?: string;
          message_id: string;
          user_id?: string | null;
          reader_email?: string | null;
          read_at?: string;
        };
        Update: {
          id?: string;
          message_id?: string;
          user_id?: string | null;
          reader_email?: string | null;
          read_at?: string;
        };
      };
    };
  };
}

// Notification types
export type NotificationType =
  | "new_annotation"
  | "annotation_reply"
  | "file_upload"
  | "file_approved"
  | "file_rejected"
  | "mention";

export type EmailDigestType = "realtime" | "daily" | "weekly" | "none";

// Integration types
export type IntegrationType = "slack" | "discord";

// Integration event types that can trigger notifications
export type IntegrationEventType =
  | "new_annotation"
  | "annotation_reply"
  | "file_uploaded"
  | "status_changed"
  | "project_viewed";

// Convenience types
export type Workspace = Database["public"]["Tables"]["workspaces"]["Row"];
export type Client = Database["public"]["Tables"]["clients"]["Row"];
export type Project = Database["public"]["Tables"]["projects"]["Row"];
export type File = Database["public"]["Tables"]["files"]["Row"];
export type FileVersion = Database["public"]["Tables"]["file_versions"]["Row"];
export type Annotation = Database["public"]["Tables"]["annotations"]["Row"];

// File with versions type
export interface FileWithVersions extends File {
  versions: FileVersion[];
}
export type AnnotationReply = Database["public"]["Tables"]["annotation_replies"]["Row"];
export type PageView = Database["public"]["Tables"]["page_views"]["Row"];
export type AnalyticsDaily = Database["public"]["Tables"]["analytics_daily"]["Row"];
export type TeamMember = Database["public"]["Tables"]["team_members"]["Row"];
export type TeamInvitation = Database["public"]["Tables"]["team_invitations"]["Row"];
export type Activity = Database["public"]["Tables"]["activities"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];
export type NotificationPreferences = Database["public"]["Tables"]["notification_preferences"]["Row"];
export type Integration = Database["public"]["Tables"]["integrations"]["Row"];
export type WebhookLog = Database["public"]["Tables"]["webhook_logs"]["Row"];
export type ClientSession = Database["public"]["Tables"]["client_sessions"]["Row"];
export type FileApproval = Database["public"]["Tables"]["file_approvals"]["Row"];
export type FigmaIntegration = Database["public"]["Tables"]["figma_integrations"]["Row"];
export type FigmaImport = Database["public"]["Tables"]["figma_imports"]["Row"];
export type ApiKey = Database["public"]["Tables"]["api_keys"]["Row"];
export type WebhookEndpoint = Database["public"]["Tables"]["webhook_endpoints"]["Row"];
export type ApiWebhookLog = Database["public"]["Tables"]["api_webhook_logs"]["Row"];
export type WorkspaceDefaultFile = Database["public"]["Tables"]["workspace_default_files"]["Row"];
export type ProjectAdminFile = Database["public"]["Tables"]["project_admin_files"]["Row"];
export type FileDownload = Database["public"]["Tables"]["file_downloads"]["Row"];
export type ProjectMessage = Database["public"]["Tables"]["project_messages"]["Row"];
export type MessageReadStatus = Database["public"]["Tables"]["message_read_status"]["Row"];

// Activity with project info for display
export interface ActivityWithProject extends Activity {
  project?: {
    name: string;
  };
}

// Extended team member type with user info
export type TeamMemberWithUser = TeamMember & {
  user?: {
    id: string;
    email: string;
    user_metadata?: {
      full_name?: string;
      avatar_url?: string;
    };
  };
  inviter?: {
    email: string;
    user_metadata?: {
      full_name?: string;
    };
  };
};

// Extended invitation type with workspace info
export type TeamInvitationWithWorkspace = TeamInvitation & {
  workspace: {
    id: string;
    name: string;
    logo_url: string | null;
  };
  inviter?: {
    email: string;
    user_metadata?: {
      full_name?: string;
    };
  };
};

// Reaction emoji type
export type ReactionEmoji = "thumbs_up" | "heart" | "party" | "eyes" | "thinking" | "x";

// Annotation reaction type
export interface AnnotationReaction {
  id: string;
  annotation_id: string | null;
  reply_id: string | null;
  user_id: string | null;
  user_name: string;
  user_email: string | null;
  emoji: ReactionEmoji;
  created_at: string;
}

// Annotation pin type
export interface AnnotationPin {
  id: string;
  annotation_id: string;
  pinned_by: string | null;
  pinned_at: string;
}

// Comment edit history
export interface CommentEditHistory {
  id: string;
  annotation_id: string | null;
  reply_id: string | null;
  previous_content: string;
  edited_at: string;
}

// Extended annotation reply with new fields
export interface ExtendedAnnotationReply extends AnnotationReply {
  user_id?: string;
  edited_at?: string;
  edit_count?: number;
  parent_reply_id?: string;
  quoted_reply_id?: string;
  quoted_text?: string;
  reactions?: ReactionCount[];
  children?: ExtendedAnnotationReply[];
}

// Reaction count for display
export interface ReactionCount {
  emoji: ReactionEmoji;
  count: number;
  users: Array<{ name: string; email?: string }>;
  hasReacted: boolean;
}

// Extended types with relations
export type AnnotationWithReplies = Annotation & {
  replies?: AnnotationReply[];
  accepted_reply_id?: string;
  edited_at?: string;
  edit_count?: number;
  reactions?: ReactionCount[];
  isPinned?: boolean;
  pinnedAt?: string;
};

// Analytics types
export interface AnalyticsOverview {
  totalViews: number;
  uniqueVisitors: number;
  totalAnnotations: number;
  filesUploaded: number;
  engagementRate: number;
}

export interface AnalyticsTrend {
  current: number;
  previous: number;
  percentChange: number;
  isPositive: boolean;
}

export interface DailyStat {
  date: string;
  views: number;
  uniqueVisitors: number;
  annotations: number;
}

export interface TopProject {
  projectId: string;
  projectName: string;
  totalViews: number;
  uniqueVisitors: number;
}

export interface AnnotationStatusBreakdown {
  pending: number;
  resolved: number;
}

// Onboarding types
export type OnboardingStep =
  | "create_project"
  | "add_client"
  | "upload_file"
  | "create_annotation"
  | "invite_collaborator";

export interface UserOnboarding {
  id: string;
  user_id: string;
  steps_completed: OnboardingStep[];
  tour_completed: boolean;
  welcome_modal_seen: boolean;
  created_at: string;
  updated_at: string;
}

export interface OnboardingProgress {
  stepsCompleted: OnboardingStep[];
  tourCompleted: boolean;
  welcomeModalSeen: boolean;
  totalSteps: number;
  completedCount: number;
  isComplete: boolean;
}

// Workflow types
export type WorkflowTransitionRule = "all_approve" | "one_approve" | "auto";
export type WorkflowAssigneeType = "user" | "role" | "client";
export type WorkflowAction = "approve" | "reject" | "request_changes";
export type WorkflowHistoryAction = "advance" | "reject" | "reset" | "complete";

export interface Workflow {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  is_template: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowStep {
  id: string;
  workflow_id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string;
  position: number;
  transition_rule: WorkflowTransitionRule;
  deadline_hours: number | null;
  notify_assignees: boolean;
  send_email: boolean;
  is_final: boolean;
  created_at: string;
}

export interface WorkflowStepAssignee {
  id: string;
  step_id: string;
  assignee_type: WorkflowAssigneeType;
  assignee_value: string;
  created_at: string;
}

export interface FileWorkflowStatus {
  id: string;
  file_id: string;
  workflow_id: string | null;
  current_step_id: string | null;
  started_at: string;
  completed_at: string | null;
  deadline_at: string | null;
  created_at: string;
}

export interface WorkflowApproval {
  id: string;
  file_workflow_id: string;
  step_id: string;
  approved_by: string | null;
  approved_by_name: string;
  approved_by_email: string | null;
  action: WorkflowAction;
  comment: string | null;
  created_at: string;
}

export interface WorkflowHistory {
  id: string;
  file_workflow_id: string;
  from_step_id: string | null;
  to_step_id: string | null;
  triggered_by: string | null;
  triggered_by_name: string | null;
  action: WorkflowHistoryAction;
  comment: string | null;
  created_at: string;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string | null;
  category: string;
  steps_config: WorkflowStepConfig[];
  is_public: boolean;
  created_at: string;
}

export interface WorkflowStepConfig {
  name: string;
  description?: string;
  color: string;
  icon: string;
  position: number;
  transition_rule?: WorkflowTransitionRule;
  deadline_hours?: number;
  notify_assignees?: boolean;
  send_email?: boolean;
  is_final?: boolean;
  assignee_type?: WorkflowAssigneeType;
  assignee_value?: string;
}

// Extended types with relations
export interface WorkflowWithSteps extends Workflow {
  steps: WorkflowStepWithAssignees[];
}

export interface WorkflowStepWithAssignees extends WorkflowStep {
  assignees: WorkflowStepAssignee[];
}

export interface FileWorkflowStatusWithDetails extends FileWorkflowStatus {
  workflow: Workflow | null;
  current_step: WorkflowStep | null;
  approvals: WorkflowApproval[];
  history: WorkflowHistoryWithSteps[];
}

export interface WorkflowHistoryWithSteps extends WorkflowHistory {
  from_step?: WorkflowStep;
  to_step?: WorkflowStep;
}

// Workflow icons available
export const WORKFLOW_ICONS = [
  "file",
  "eye",
  "check",
  "users",
  "user",
  "palette",
  "shield",
  "stamp",
  "clock",
  "star",
  "flag",
  "lock",
  "unlock",
  "send",
  "message",
  "circle",
] as const;

export type WorkflowIcon = typeof WORKFLOW_ICONS[number];

// Workflow colors available
export const WORKFLOW_COLORS = [
  { name: "Gray", value: "#6b7280" },
  { name: "Red", value: "#ef4444" },
  { name: "Orange", value: "#f59e0b" },
  { name: "Yellow", value: "#eab308" },
  { name: "Green", value: "#10b981" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Pink", value: "#ec4899" },
] as const;

// ==================== PROJECT SPACES ====================

export type SpaceIcon = "folder" | "file" | "image" | "video" | "check" | "settings" | "star" | "clock" | "send";

export interface ProjectSpace {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  icon: SpaceIcon;
  color: string;
  position: number;
  client_visible: boolean;
  requires_validation: boolean;
  validation_status: ValidationStatus | null;
  validated_at: string | null;
  validated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectSpaceWithFiles extends ProjectSpace {
  files: Array<{
    id: string;
    title: string;
    type: "image" | "video" | "pdf";
    url: string;
    status: "draft" | "review" | "approved" | "rejected";
    annotations?: Array<{ id: string; comment: string; resolved: boolean }>;
  }>;
  file_count: number;
}

export interface FileWithSpace {
  id: string;
  project_id: string;
  space_id: string | null;
  title: string;
  type: "image" | "video" | "pdf";
  url: string;
  thumbnail_url: string | null;
  version: number;
  status: "draft" | "review" | "approved" | "rejected";
  created_at: string;
}

export const SPACE_ICONS: { icon: SpaceIcon; label: string }[] = [
  { icon: "folder", label: "Dossier" },
  { icon: "file", label: "Document" },
  { icon: "image", label: "Image" },
  { icon: "video", label: "Vidéo" },
  { icon: "check", label: "Validé" },
  { icon: "settings", label: "Paramètres" },
  { icon: "star", label: "Favori" },
  { icon: "clock", label: "En cours" },
  { icon: "send", label: "Livraison" },
];

export const SPACE_COLORS = [
  { name: "Orange", value: "#FF6B35" },
  { name: "Blue", value: "#3B82F6" },
  { name: "Green", value: "#10B981" },
  { name: "Purple", value: "#8B5CF6" },
  { name: "Pink", value: "#EC4899" },
  { name: "Yellow", value: "#F59E0B" },
  { name: "Teal", value: "#14B8A6" },
  { name: "Red", value: "#EF4444" },
] as const;
