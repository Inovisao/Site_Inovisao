export type UserRole = "system_admin" | "professor" | "participant";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: "bearer";
}

export interface UserRead {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserUpdate {
  name?: string;
  role?: UserRole;
  is_active?: boolean;
}

export type ContentStatus = "draft" | "published" | "archived";
export type CourseIcon = "book-open" | "terminal" | "brain-circuit" | "flask-conical";

export interface CourseRead {
  id: string;
  title: string;
  description: string;
  status: ContentStatus;
  icon: CourseIcon;
  created_at: string;
  updated_at: string;
}

export interface LearningPathRead {
  id: string;
  title: string;
  description: string;
  icon: CourseIcon;
  status: ContentStatus;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface ApiErrorResponse {
  detail?: string | Array<Record<string, unknown>>;
}
