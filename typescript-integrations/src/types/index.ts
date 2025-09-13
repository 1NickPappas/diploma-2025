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


// Merkle Tree types for privacy-preserving IoT data verification
// Updated for single-device, multi-sensor architecture

// Raw sensor reading from a single sensor on an IoT device
export interface SensorReading {
  deviceId: string      // Which device produced this reading
  timestamp: number     // When the reading was taken (Unix timestamp)
  sensorType: string    // Type of sensor (temperature, heart_rate, pressure, etc.)
  value: number         // The actual sensor value
  unit: string          // Unit of measurement (°C, bpm, kPa, etc.)
  sequence: number      // Sequential number per sensor type to prevent replay attacks
}

// Multi-sensor data from a single IoT device at one timestamp
export interface DeviceSnapshot {
  deviceId: string      // Unique device identifier
  timestamp: number     // When all sensors were read
  readings: {           // Multiple sensor readings at same time
    [sensorType: string]: {
      value: number
      unit: string
      sequence: number  // Per-sensor sequence number
    }
  }
}

// Device batch configuration for timing control
export interface DeviceConfig {
  deviceId: string      // Unique device identifier
  sensorTypes: string[] // List of sensor types this device has
  readingIntervalMs: number // How often to collect data (default: 10 seconds)
  batchIntervalMs: number   // How often to create Merkle root (default: 10 minutes)
  mockTimers?: boolean  // For testing - use mocked timers instead of real time
}

// Node in the Merkle tree structure
export interface MerkleNode {
  hash: string          // SHA-256 hash of this node
  left?: MerkleNode     // Left child (for internal nodes)
  right?: MerkleNode    // Right child (for internal nodes)
  data?: string         // Original data (for leaf nodes only)
  index?: number        // Position in the tree (for leaf nodes)
}

// Cryptographic proof that a specific reading exists in the device batch
export interface MerkleProof {
  leaf: string          // Hash of the original reading
  proofPath: Array<{    // Path from leaf to root
    hash: string        // Hash of sibling node
    direction: 'left' | 'right'  // Which side the sibling is on
  }>
  root: string          // Root hash to verify against
  deviceId: string      // Which device this proof is for
}

// Metadata stored on Sui blockchain - device-specific batch information
export interface DeviceBatchMetadata {
  batchId: string       // Unique identifier for this device batch
  deviceId: string      // Which device this batch belongs to
  timestamp: number     // When batch was created and pushed to blockchain
  sensorCount: number   // Number of sensor types in this device
  readingCount: number  // Total number of readings in batch (typically 60 for 10min)
  merkleRoot: string    // Root hash - proves device data integrity without revealing data
  batchStartTime: number // When data collection for this batch started
  batchEndTime: number   // When data collection for this batch ended
}

// Result of verifying a proof
export interface VerificationResult {
  isValid: boolean      // Whether the proof is valid
  error?: string        // Error message if validation failed
  computedRoot?: string // Root hash computed during verification
  deviceId?: string     // Which device this verification is for
}

// Device status and statistics
export interface DeviceStatus {
  deviceId: string      // Device identifier
  isActive: boolean     // Whether device is currently collecting data
  currentBatch: {       // Current batch being collected
    readingCount: number
    sensorCount: number
    startTime: number
    nextBatchTime: number // When current batch will be processed
  }
  lastBatch?: DeviceBatchMetadata // Most recent completed batch
  totalBatches: number  // Total number of batches processed
}