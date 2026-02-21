import type {
  RollbarApiResponse,
  RollbarDeploy,
  RollbarEnvironment,
  RollbarItem,
  RollbarListResult,
  RollbarOccurrence,
  RollbarProject,
  RollbarUser,
} from "./types.js";

export interface RollbarClientConfig {
  projectToken?: string;
  accountToken?: string;
  projectId?: string;
  baseUrl?: string;
}

export class RollbarClient {
  private readonly baseUrl: string;
  private readonly projectToken: string | undefined;
  private readonly accountToken: string | undefined;
  private readonly projectId: string | undefined;

  constructor(config: RollbarClientConfig = {}) {
    this.baseUrl = config.baseUrl ?? "https://api.rollbar.com/api/1";
    this.projectToken = config.projectToken ?? process.env["ROLLBAR_PROJECT_TOKEN"];
    this.accountToken = config.accountToken ?? process.env["ROLLBAR_ACCOUNT_TOKEN"];
    this.projectId = config.projectId ?? process.env["ROLLBAR_PROJECT_ID"];
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  private requireProjectToken(): string {
    if (!this.projectToken) {
      throw new Error(
        "ROLLBAR_PROJECT_TOKEN is required for this operation. " +
          "Set it via --token flag or ROLLBAR_PROJECT_TOKEN environment variable.",
      );
    }
    return this.projectToken;
  }

  private requireAccountToken(): string {
    if (!this.accountToken) {
      throw new Error(
        "ROLLBAR_ACCOUNT_TOKEN is required for this operation. " +
          "Set it via --account-token flag or ROLLBAR_ACCOUNT_TOKEN environment variable.",
      );
    }
    return this.accountToken;
  }

  private resolveProjectId(override?: string | number): string {
    const id = override?.toString() ?? this.projectId;
    if (!id) {
      throw new Error(
        "A project ID is required for this operation. " +
          "Set it via --project-id flag or ROLLBAR_PROJECT_ID environment variable.",
      );
    }
    return id;
  }

  private async request<T>(
    path: string,
    token: string,
    params?: Record<string, string | number>,
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, String(value));
      }
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "X-Rollbar-Access-Token": token,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const body = await response.text();
      let detail: string;
      try {
        const parsed = JSON.parse(body) as { message?: string };
        detail = parsed.message ?? body;
      } catch {
        detail = body;
      }
      throw new Error(
        `Rollbar API error (${response.status} ${response.statusText}): ${detail}`,
      );
    }

    const json = (await response.json()) as RollbarApiResponse<T>;

    if (json.err !== 0) {
      throw new Error(
        `Rollbar API returned error code ${json.err}: ${json.message ?? "unknown error"}`,
      );
    }

    return json.result;
  }

  // ---------------------------------------------------------------------------
  // Project-token endpoints
  // ---------------------------------------------------------------------------

  /** List items (errors) with optional filters. */
  async listItems(options: {
    status?: string;
    level?: string;
    environment?: string;
    limit?: number;
    page?: number;
  } = {}): Promise<RollbarListResult<RollbarItem>> {
    const token = this.requireProjectToken();
    const params: Record<string, string | number> = {};
    if (options.status) params["status"] = options.status;
    if (options.level) params["level"] = options.level;
    if (options.environment) params["environment"] = options.environment;
    if (options.limit !== undefined) params["limit"] = options.limit;
    if (options.page !== undefined) params["page"] = options.page;

    return this.request<RollbarListResult<RollbarItem>>("/items", token, params);
  }

  /** Get a single item by its internal Rollbar ID. */
  async getItem(id: number): Promise<RollbarItem> {
    const token = this.requireProjectToken();
    return this.request<RollbarItem>(`/item/${id}`, token);
  }

  /** Get a single item by its project-scoped counter (the number shown in the Rollbar UI). */
  async getItemByCounter(counter: number): Promise<RollbarItem> {
    const token = this.requireProjectToken();
    return this.request<RollbarItem>(`/item_by_counter/${counter}`, token);
  }

  /** Get a single item by an occurrence UUID that belongs to it. */
  async getItemByUuid(uuid: string): Promise<RollbarItem> {
    const token = this.requireProjectToken();
    return this.request<RollbarItem>(`/item/${uuid}`, token);
  }

  /** List occurrences, optionally scoped to a specific item. */
  async listOccurrences(options: {
    itemId?: number;
    limit?: number;
    page?: number;
  } = {}): Promise<RollbarListResult<RollbarOccurrence>> {
    const token = this.requireProjectToken();
    const params: Record<string, string | number> = {};
    if (options.limit !== undefined) params["limit"] = options.limit;
    if (options.page !== undefined) params["page"] = options.page;

    const endpoint = options.itemId
      ? `/item/${options.itemId}/instances`
      : "/occurrences";

    return this.request<RollbarListResult<RollbarOccurrence>>(endpoint, token, params);
  }

  /** Get a single occurrence by ID. */
  async getOccurrence(id: string): Promise<RollbarOccurrence> {
    const token = this.requireProjectToken();
    return this.request<RollbarOccurrence>(`/instance/${id}`, token);
  }

  /** List environments for a project. */
  async listEnvironments(projectId?: string | number): Promise<RollbarEnvironment[]> {
    const token = this.requireProjectToken();
    const resolvedId = this.resolveProjectId(projectId);
    return this.request<RollbarEnvironment[]>(
      `/project/${resolvedId}/environments`,
      token,
    );
  }

  /** List deploys for a project. */
  async listDeploys(options: {
    projectId?: string | number;
    environment?: string;
    limit?: number;
    page?: number;
  } = {}): Promise<RollbarListResult<RollbarDeploy>> {
    const token = this.requireProjectToken();
    const resolvedId = this.resolveProjectId(options.projectId);
    const params: Record<string, string | number> = {};
    if (options.environment) params["environment"] = options.environment;
    if (options.limit !== undefined) params["limit"] = options.limit;
    if (options.page !== undefined) params["page"] = options.page;

    return this.request<RollbarListResult<RollbarDeploy>>(
      `/project/${resolvedId}/deploys`,
      token,
      params,
    );
  }

  /** Get a single deploy by ID. */
  async getDeploy(deployId: number): Promise<RollbarDeploy> {
    const token = this.requireProjectToken();
    return this.request<RollbarDeploy>(`/deploy/${deployId}`, token);
  }

  // ---------------------------------------------------------------------------
  // Account-token endpoints
  // ---------------------------------------------------------------------------

  /** List all projects visible to the account token. */
  async listProjects(): Promise<RollbarProject[]> {
    const token = this.requireAccountToken();
    return this.request<RollbarProject[]>("/projects", token);
  }

  /** Get a single project by ID. */
  async getProject(projectId?: string | number): Promise<RollbarProject> {
    const token = this.requireAccountToken();
    const resolvedId = this.resolveProjectId(projectId);
    return this.request<RollbarProject>(`/project/${resolvedId}`, token);
  }

  /** List all users in the account. */
  async listUsers(): Promise<RollbarUser[]> {
    const token = this.requireAccountToken();
    return this.request<RollbarUser[]>("/users", token);
  }

  /** Get a single user by ID. */
  async getUser(id: number): Promise<RollbarUser> {
    const token = this.requireAccountToken();
    return this.request<RollbarUser>(`/user/${id}`, token);
  }
}
