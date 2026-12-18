// Mirrors the backend DTOs (Threshold_Alert_Backend, com.example.thresholdalert.dto).

export type Role = "ADMIN" | "OPERATOR";
export type AlertType = "BELOW_MIN" | "ABOVE_MAX";
export type ValueStatus = "NORMAL" | "ALERT";

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  status: number;
  path: string;
  timestamp: string;
  errors?: Record<string, string>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthData {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessTokenExpiresInSeconds: number;
  user: User;
}

export interface UserRef {
  userId: string;
  name: string;
}

export interface Threshold {
  id: string;
  metricName: string;
  unit: string;
  minValue: number;
  maxValue: number;
  active: boolean;
  createdBy: UserRef | null;
  createdAt: string;
  updatedAt: string;
}

export interface ThresholdInput {
  metricName: string;
  unit: string;
  minValue: number;
  maxValue: number;
}

export interface MonitoredValue {
  id: string;
  metricName: string;
  value: number;
  thresholdId: string;
  submittedBy: UserRef | null;
  status: ValueStatus;
  submittedAt: string;
}

export interface Alert {
  id: string;
  monitoredValueId: string;
  thresholdId: string;
  metricName: string;
  submittedValue: number;
  alertType: AlertType;
  breachedLimit: number;
  thresholdSnapshot: { minValue: number; maxValue: number; unit: string };
  message: string;
  submittedBy: UserRef | null;
  createdAt: string;
}
