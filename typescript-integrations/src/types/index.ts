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

// Merkle Tree types for privacy-preserving IoT data verification

// Raw sensor reading - the actual data from IoT devices
export interface SensorReading {
  deviceId: string      // Which device produced this reading
  timestamp: number     // When the reading was taken (Unix timestamp)
  sensorType: string    // Type of sensor (temperature, heart_rate, etc.)
  value: number         // The actual sensor value
  unit: string          // Unit of measurement (°C, bpm, etc.)
  sequence: number      // Sequential number to prevent replay attacks
}

// Node in the Merkle tree structure
export interface MerkleNode {
  hash: string          // SHA-256 hash of this node
  left?: MerkleNode     // Left child (for internal nodes)
  right?: MerkleNode    // Right child (for internal nodes)
  data?: string         // Original data (for leaf nodes only)
  index?: number        // Position in the tree (for leaf nodes)
}

// Cryptographic proof that a specific reading exists in the batch
export interface MerkleProof {
  leaf: string          // Hash of the original reading
  proofPath: Array<{    // Path from leaf to root
    hash: string        // Hash of sibling node
    direction: 'left' | 'right'  // Which side the sibling is on
  }>
  root: string          // Root hash to verify against
}

// Metadata stored on Sui blockchain - only the root hash, no sensitive data
export interface BatchMetadata {
  batchId: string       // Unique identifier for this batch
  timestamp: number     // When batch was created
  deviceCount: number   // Number of unique devices in batch
  readingCount: number  // Total number of readings
  merkleRoot: string    // Root hash - proves batch integrity without revealing data
}

// Result of verifying a proof
export interface VerificationResult {
  isValid: boolean      // Whether the proof is valid
  error?: string        // Error message if validation failed
  computedRoot?: string // Root hash computed during verification
}