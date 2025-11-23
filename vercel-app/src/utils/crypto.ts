/**
 * Cryptographic utilities for Merkle tree implementation
 */

import { createHash } from 'crypto'
import type { SensorReading } from '../types/sensor-reading'

// Constants for security
const LEAF_PREFIX = '0x00'    // Prefix for leaf nodes to prevent second preimage attacks
const INTERNAL_PREFIX = '0x01' // Prefix for internal nodes

/**
 * Creates a SHA-256 hash of the input data
 * Used throughout the Merkle tree for consistent hashing
 */
export function sha256(data: string): string {
  return createHash('sha256').update(data).digest('hex')
}

/**
 * Converts a sensor reading to a consistent string format for hashing
 * Order of fields matters - changing this breaks existing proofs!
 */
export function serializeReading(reading: SensorReading): string {
  // Use deterministic JSON serialization
  return JSON.stringify({
    deviceId: reading.deviceId,
    timestamp: reading.timestamp,
    sensorType: reading.sensorType,
    value: reading.value,
    unit: reading.unit,
    sequence: reading.sequence
  })
}

/**
 * Creates a leaf hash with proper prefix to prevent attacks
 * Leaf nodes represent actual sensor readings
 */
export function hashLeaf(reading: SensorReading): string {
  const serialized = serializeReading(reading)
  return sha256(LEAF_PREFIX + serialized)
}

/**
 * Creates an internal node hash with proper prefix
 * Internal nodes combine two child hashes
 */
export function hashInternal(left: string, right: string): string {
  // Ensure consistent ordering regardless of input order
  const sortedHashes = [left, right].sort()
  return sha256(INTERNAL_PREFIX + sortedHashes[0] + sortedHashes[1])
}

/**
 * Generates a unique device batch ID for single-device batches
 * Used to identify device-specific batches on the blockchain
 */
export function generateDeviceBatchId(deviceId: string, timestamp: number, readingCount: number): string {
  const data = `device_batch_${deviceId}_${timestamp}_${readingCount}_${Math.random()}`
  return sha256(data).substring(0, 16) // Use first 16 chars for shorter ID
}

/**
 * Chains two Merkle roots together to create cumulative root
 * Used for historical verification: newRoot = Hash(previousRoot + currentBatchRoot)
 * This allows a single on-chain root to commit to entire data history
 */
export function chainMerkleRoots(previousRoot: string, newBatchRoot: string): string {
  // Concatenate the two roots and hash them
  return sha256(previousRoot + newBatchRoot)
}