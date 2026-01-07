/**
 * Retool API Client
 * Wraps Retool's REST API for use by the MCP server
 */

export interface RetoolApp {
  id: string;
  name: string;
  uuid: string;
  createdAt: string;
  updatedAt: string;
  folderId?: string;
}

export interface RetoolResource {
  id: string;
  name: string;
  type: string;
  displayName?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RetoolQuery {
  id: string;
  name: string;
  type: string;
  resourceName?: string;
  query?: string;
  rawQuery?: string;
  queryConfig?: Record<string, unknown>;
}

export interface RetoolComponent {
  id: string;
  type: string;
  properties?: Record<string, unknown>;
  children?: RetoolComponent[];
}

export interface RetoolAppDetails {
  id: string;
  name: string;
  uuid: string;
  queries: RetoolQuery[];
  components?: RetoolComponent[];
}

export interface RetoolFolder {
  id: string;
  name: string;
  parentFolderId?: string;
}

export class RetoolClient {
  private baseUrl: string;
  private apiToken: string;

  constructor(apiToken: string, baseUrl?: string) {
    this.apiToken = apiToken;
    // Default to cloud Retool, can be overridden for self-hosted
    this.baseUrl = baseUrl || "https://api.retool.com";
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.apiToken}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Retool API error: ${response.status} ${response.statusText} - ${errorText}`
      );
    }

    return response.json() as Promise<T>;
  }

  /**
   * List all apps accessible to the API token
   */
  async listApps(): Promise<RetoolApp[]> {
    const response = await this.request<{ data: RetoolApp[] }>("/api/v2/apps");
    return response.data || [];
  }

  /**
   * Get details of a specific app including queries
   */
  async getApp(appId: string): Promise<RetoolAppDetails> {
    const response = await this.request<{ data: RetoolAppDetails }>(
      `/api/v2/apps/${appId}`
    );
    return response.data;
  }

  /**
   * List all resources (database connections, API configs, etc.)
   */
  async listResources(): Promise<RetoolResource[]> {
    const response = await this.request<{ data: RetoolResource[] }>(
      "/api/v2/resources"
    );
    return response.data || [];
  }

  /**
   * Get details of a specific resource
   */
  async getResource(resourceId: string): Promise<RetoolResource> {
    const response = await this.request<{ data: RetoolResource }>(
      `/api/v2/resources/${resourceId}`
    );
    return response.data;
  }

  /**
   * List folders to understand app organization
   */
  async listFolders(): Promise<RetoolFolder[]> {
    const response = await this.request<{ data: RetoolFolder[] }>(
      "/api/v2/folders"
    );
    return response.data || [];
  }

  /**
   * Export an app's full configuration (for deep analysis)
   */
  async exportApp(appId: string): Promise<Record<string, unknown>> {
    const response = await this.request<{ data: Record<string, unknown> }>(
      `/api/v2/apps/${appId}/export`
    );
    return response.data;
  }

  /**
   * Search for apps by name
   */
  async searchApps(query: string): Promise<RetoolApp[]> {
    const apps = await this.listApps();
    const lowerQuery = query.toLowerCase();
    return apps.filter(
      (app) =>
        app.name.toLowerCase().includes(lowerQuery) ||
        app.uuid.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get all queries from an app with their SQL/API configurations
   */
  async getAppQueries(appId: string): Promise<RetoolQuery[]> {
    const app = await this.getApp(appId);
    return app.queries || [];
  }
}
