// Mock types for IoT Health Sui application

export type DeviceStatus = "active" | "inactive" | "error";
export type UserRole = "provider" | "consumer";
export type PermissionLevel = "read" | "read_write";
export type DeviceType = "medical" | "industrial" | "smart_home";

export interface SensorReading {
  value: number;
  unit: string;
  timestamp: number;
  sequence?: number;
}

export interface DeviceSnapshot {
  deviceId: string;
  timestamp: number;
  readings: Record<string, SensorReading>;
}

export interface Device {
  id: string;
  name: string;
  description?: string;
  type: DeviceType;
  sensors: string[];
  status: DeviceStatus;
  owner: string;
  lastReading?: number;
  accessCount: number;
  merkleRoot?: string;
  sealPolicyId?: string;
  createdAt: number;
}

export interface UserPermission {
  userId: string;
  deviceId: string;
  level: PermissionLevel;
  grantedAt: number;
  expiresAt?: number;
}

export interface MerkleProof {
  leaf: string;
  proof: string[];
  root: string;
}

export interface MarketplaceDevice extends Device {
  price: number; // in SUI
  hasAccess: boolean;
}

export interface WalletState {
  connected: boolean;
  address?: string;
  balance?: number;
  role?: UserRole;
}
