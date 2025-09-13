/**
 * Core types and interfaces for IoT Health Sui integrations
 */

// Device types
export interface IoTDevice {
  id: string
  type: string
  name: string
  status: 'online' | 'offline' | 'error'
  lastSeen: Date
}

// Health data types
export interface HealthData {
  deviceId: string
  timestamp: Date
  metrics: Record<string, number>
  validated: boolean
}

// Blockchain transaction types
export interface TransactionResult {
  success: boolean
  transactionId?: string
  error?: string
}

export type DeviceStatus = IoTDevice['status']