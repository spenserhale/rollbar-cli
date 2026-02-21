// Rollbar API entity types

export interface RollbarItem {
  id: number;
  counter: number;
  environment: string;
  framework: string;
  level: string;
  timestamp: number;
  title: string;
  total_occurrences: number;
  last_occurrence_timestamp: number;
  first_occurrence_timestamp: number;
  status: string;
  assigned_user_id?: number;
}

export interface RollbarOccurrence {
  id: string;
  timestamp: number;
  item_id: number;
  language: string;
  level: string;
  framework: string;
  body: {
    trace?: {
      frames: Array<{
        filename: string;
        lineno: number;
        colno?: number;
        method: string;
        code?: string;
      }>;
      exception: {
        class: string;
        message: string;
      };
    };
    message?: {
      body: string;
    };
  };
  request?: {
    url: string;
    method: string;
    headers: Record<string, string>;
    params: Record<string, string>;
    GET: Record<string, string>;
    POST: Record<string, string>;
  };
  person?: {
    id: string;
    username?: string;
    email?: string;
  };
}

export interface RollbarProject {
  id: number;
  name: string;
  status: string;
  account_id: number;
}

export interface RollbarEnvironment {
  id: number;
  name: string;
}

export interface RollbarUser {
  id: number;
  username: string;
  email: string;
  access_level: number;
}

export interface RollbarDeploy {
  id: number;
  environment: string;
  revision: string;
  comment: string;
  timestamp: number;
  local_username: string;
  project_id: number;
}

// Rollbar API response wrappers

export interface RollbarApiResponse<T> {
  err: number;
  result: T;
  message?: string;
}

export interface RollbarListResult<T> {
  items?: T[];
  instances?: T[];
  deploys?: T[];
  page?: number;
  total_count?: number | null;
}
