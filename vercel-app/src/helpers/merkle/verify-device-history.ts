/**
 * Merkle Root Verification for Device History
 *
 * Verifies data integrity by reconstructing the cumulative Merkle root chain
 * and comparing it with the on-chain root stored in DeviceHistory
 */

import { MerkleTree } from "@/utils/merkle-tree";
import { chainMerkleRoots } from "@/utils/crypto";
import type { SensorReading } from "@/types/sensor-reading";
import type { BatchPayload } from "../sui/decrypt-batch";

export interface VerificationProgress {
  currentBatch: number;
  totalBatches: number;
  status: 'verifying' | 'success' | 'failed';
  message: string;
}

export interface VerificationResult {
  isValid: boolean;
  computedRoot: string;
  onChainRoot: string;
  batchCount: number;
  failedAtBatch?: number;
  error?: string;
}

/**
 * Convert BatchPayload readings to SensorReading format for Merkle tree
 *
 * IMPORTANT: Must match the exact format used by device-data-submitter.ts
 * - Creates ONE SensorReading per snapshot (not per sensor type)
 * - Uses sensorType: "multi_sensor_snapshot"
 * - Uses first sensor's value as the primary value
 */
function convertToSensorReadings(batch: BatchPayload): SensorReading[] {
  const readings: SensorReading[] = [];

  batch.readings.forEach((reading, index) => {
    // Get first sensor value (excluding timestamp and reading_index)
    const sensorEntries = Object.entries(reading).filter(
      ([key]) => key !== 'timestamp' && key !== 'reading_index'
    );

    const firstSensorValue = sensorEntries.length > 0 && typeof sensorEntries[0][1] === 'number'
      ? sensorEntries[0][1]
      : 0;

    // Create ONE reading per snapshot (matching device submitter format)
    readings.push({
      deviceId: batch.device_address,
      timestamp: reading.timestamp,
      sensorType: "multi_sensor_snapshot",  // Fixed type used by device submitter
      value: firstSensorValue,               // First sensor's value
      unit: "snapshot",
      sequence: reading.reading_index,
    });
  });

  return readings;
}

/**
 * Get unit for sensor type (helper function)
 */
function getSensorUnit(sensorType: string): string {
  const units: Record<string, string> = {
    temp: '°C',
    temperature: '°C',
    oxyg: '%',
    oxygen: '%',
    co2: 'ppm',
    humidity: '%',
    heart_rate: 'bpm',
    blood_pressure_systolic: 'mmHg',
    blood_pressure_diastolic: 'mmHg',
  };
  return units[sensorType] || '';
}

/**
 * Verify device history by reconstructing cumulative Merkle root chain
 *
 * @param batches - Decrypted batches in chronological order
 * @param onChainRoot - Current Merkle root from DeviceHistory object
 * @param onProgress - Optional callback for progress updates
 * @returns Verification result with computed vs on-chain root comparison
 */
export async function verifyDeviceHistory(
  batches: BatchPayload[],
  onChainRoot: string,
  onProgress?: (progress: VerificationProgress) => void
): Promise<VerificationResult> {
  if (batches.length === 0) {
    return {
      isValid: false,
      computedRoot: '',
      onChainRoot,
      batchCount: 0,
      error: 'No batches to verify',
    };
  }

  try {
    let cumulativeRoot = '';

    // Process each batch and build cumulative root
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];

      // Report progress
      if (onProgress) {
        onProgress({
          currentBatch: i + 1,
          totalBatches: batches.length,
          status: 'verifying',
          message: `Verifying batch ${i + 1} of ${batches.length}...`,
        });
      }

      // Convert batch readings to SensorReading format
      const sensorReadings = convertToSensorReadings(batch);

      if (sensorReadings.length === 0) {
        return {
          isValid: false,
          computedRoot: cumulativeRoot,
          onChainRoot,
          batchCount: batches.length,
          failedAtBatch: i + 1,
          error: `Batch ${i + 1} has no readings`,
        };
      }

      // Build Merkle tree for this batch
      const merkleTree = new MerkleTree(sensorReadings);
      const batchRoot = merkleTree.getRootHash();

      // Chain the roots
      if (i === 0) {
        // First batch: root = MerkleTree(batch1)
        cumulativeRoot = batchRoot;
      } else {
        // Subsequent batches: root = Hash(previousRoot + batchRoot)
        cumulativeRoot = chainMerkleRoots(cumulativeRoot, batchRoot);
      }
    }

    // Compare computed root with on-chain root
    // Remove '0x' prefix if present for comparison
    const normalizedComputedRoot = cumulativeRoot.startsWith('0x')
      ? cumulativeRoot.slice(2)
      : cumulativeRoot;
    const normalizedOnChainRoot = onChainRoot.startsWith('0x')
      ? onChainRoot.slice(2)
      : onChainRoot;

    const isValid = normalizedComputedRoot === normalizedOnChainRoot;

    // Report final status
    if (onProgress) {
      onProgress({
        currentBatch: batches.length,
        totalBatches: batches.length,
        status: isValid ? 'success' : 'failed',
        message: isValid
          ? 'Verification successful - all data matches blockchain'
          : 'Verification failed - computed root does not match on-chain root',
      });
    }

    return {
      isValid,
      computedRoot: normalizedComputedRoot,
      onChainRoot: normalizedOnChainRoot,
      batchCount: batches.length,
      error: isValid ? undefined : 'Computed root does not match on-chain root',
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    if (onProgress) {
      onProgress({
        currentBatch: batches.length,
        totalBatches: batches.length,
        status: 'failed',
        message: `Verification failed: ${errorMessage}`,
      });
    }

    return {
      isValid: false,
      computedRoot: '',
      onChainRoot,
      batchCount: batches.length,
      error: errorMessage,
    };
  }
}
