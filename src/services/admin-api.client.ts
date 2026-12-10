import { adminAuthService } from "./admin-auth.service";
import type { AdminRole } from "../types/admin";
import type { AuthorizedAdminEntry } from "../config/admin-allowlist";

export interface AdminApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

class AdminApiClient {
  private getHeaders(): HeadersInit {
    const firebaseToken = adminAuthService.getFirebaseIdToken();
    const adminKey = adminAuthService.getAdminKey();
    return {
      "Content-Type": "application/json",
      ...(adminKey ? { "x-admin-key": adminKey } : {}),
      Authorization: `Bearer ${firebaseToken || adminKey}`,
    };
  }

  private async getFreshHeaders(): Promise<HeadersInit> {
    const freshToken = (await adminAuthService.getFreshFirebaseIdToken()) || adminAuthService.getFirebaseIdToken();
    const adminKey = adminAuthService.getAdminKey();
    return {
      "Content-Type": "application/json",
      ...(adminKey ? { "x-admin-key": adminKey } : {}),
      Authorization: `Bearer ${freshToken || adminKey}`,
    };
  }

  public async getMetrics(): Promise<AdminApiResponse<any>> {
    try {
      const res = await fetch("/api/admin/metrics", {
        headers: this.getHeaders(),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Network error fetching metrics." };
    }
  }

  public async getHealth(): Promise<AdminApiResponse<any>> {
    try {
      const res = await fetch("/api/admin/health", {
        headers: this.getHeaders(),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Network error fetching health status." };
    }
  }

  public async getAuditLogs(): Promise<AdminApiResponse<any>> {
    try {
      const res = await fetch("/api/admin/audit", {
        headers: this.getHeaders(),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Network error fetching audit logs." };
    }
  }

  public async fetchCorpus(params?: { category?: string; status?: string; limit?: number }): Promise<AdminApiResponse<any>> {
    try {
      let query = "/api/content?limit=" + (params?.limit || 100);
      if (params?.category) query += `&category=${encodeURIComponent(params.category)}`;
      const res = await fetch(query);
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Network error fetching corpus." };
    }
  }

  public async triggerImportJob(source: string): Promise<AdminApiResponse<any>> {
    try {
      const res = await fetch("/api/importer/jobs", {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify({ sourceId: source }),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to trigger import pipeline." };
    }
  }

  public async fetchDonations(): Promise<AdminApiResponse<any>> {
    try {
      const res = await fetch("/api/donations/stats", {
        headers: this.getHeaders(),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to fetch donations." };
    }
  }

  public async runReconciliation(): Promise<AdminApiResponse<any>> {
    try {
      const res = await fetch("/api/tests/data-reconciliation/run", {
        method: "POST",
        headers: this.getHeaders(),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to run reconciliation." };
    }
  }

  public async triggerBackupDrill(): Promise<AdminApiResponse<any>> {
    try {
      const res = await fetch("/api/tests/backup-restore/run", {
        method: "POST",
        headers: this.getHeaders(),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to trigger backup drill." };
    }
  }

  public async getAuthorizedAdmins(): Promise<AdminApiResponse<AuthorizedAdminEntry[]>> {
    try {
      const res = await fetch("/api/admin/auth/allowlist", {
        headers: await this.getFreshHeaders(),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to fetch authorized admin users." };
    }
  }

  public async addAuthorizedAdmin(payload: {
    email: string;
    role: AdminRole;
    displayName?: string;
    uid?: string;
    notes?: string;
  }): Promise<AdminApiResponse<AuthorizedAdminEntry>> {
    try {
      const res = await fetch("/api/admin/auth/allowlist", {
        method: "POST",
        headers: await this.getFreshHeaders(),
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to authorize admin user." };
    }
  }

  public async removeAuthorizedAdmin(email: string): Promise<AdminApiResponse<void>> {
    try {
      const res = await fetch(`/api/admin/auth/allowlist/${encodeURIComponent(email)}`, {
        method: "DELETE",
        headers: await this.getFreshHeaders(),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to revoke admin access." };
    }
  }
}

export const adminApiClient = new AdminApiClient();
