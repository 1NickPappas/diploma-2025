/**
 * Batch processor for IoT sensor readings
 * Collects readings and creates Merkle trees for blockchain submission
 */

import type { SensorReading, BatchMetadata, MerkleProof } from '../types'
import { MerkleTree } from './merkle-tree'
import { generateBatchId } from './crypto'

export class BatchProcessor {
  private currentBatch: SensorReading[] = []
  private completedBatches: Map<string, { tree: MerkleTree; metadata: BatchMetadata }> = new Map()
  private batchTimer: NodeJS.Timeout | null = null

  constructor(
    private readonly maxBatchSize: number = 100,    // Maximum readings per batch
    private readonly maxBatchTimeMs: number = 600000, // 10 minutes timeout
    private readonly onBatchReady?: (metadata: BatchMetadata) => void // Callback when batch is ready
  ) {}

  /**
   * Adds a new sensor reading to the current batch
   * Automatically processes batch when size or time limits are reached
   */
  addReading(reading: SensorReading): void {
    // Validate reading
    if (!this.isValidReading(reading)) {
      throw new Error('Invalid sensor reading provided')
    }

    this.currentBatch.push(reading)

    // Start batch timer on first reading
    if (this.currentBatch.length === 1) {
      this.startBatchTimer()
    }

    // Process batch if size limit reached
    if (this.currentBatch.length >= this.maxBatchSize) {
      this.processBatch()
    }
  }

  /**
   * Manually processes the current batch (even if not full)
   * Useful for testing or forced processing
   */
  processBatch(): BatchMetadata | null {
    if (this.currentBatch.length === 0) {
      return null
    }

    // Clear timer
    if (this.batchTimer) {
      clearTimeout(this.batchTimer)
      this.batchTimer = null
    }

    // Create Merkle tree for the batch
    const tree = new MerkleTree([...this.currentBatch])
    const timestamp = Date.now()

    // Generate metadata for blockchain submission
    const metadata: BatchMetadata = {
      batchId: generateBatchId(timestamp, this.currentBatch.length),
      timestamp,
      deviceCount: this.getUniqueDeviceCount(this.currentBatch),
      readingCount: this.currentBatch.length,
      merkleRoot: tree.getRootHash()
    }

    // Store completed batch for proof generation
    this.completedBatches.set(metadata.batchId, { tree, metadata })

    // Clear current batch
    this.currentBatch = []

    // Notify callback
    this.onBatchReady?.(metadata)

    return metadata
  }

  /**
   * Generates a proof for a specific reading in a completed batch
   * This allows verification without revealing other readings
   */
  generateProof(reading: SensorReading, batchId: string): MerkleProof {
    const batch = this.completedBatches.get(batchId)

    if (!batch) {
      throw new Error(`Batch ${batchId} not found`)
    }

    return batch.tree.generateProof(reading)
  }

  /**
   * Gets metadata for a completed batch
   */
  getBatchMetadata(batchId: string): BatchMetadata | null {
    const batch = this.completedBatches.get(batchId)
    return batch?.metadata ?? null
  }

  /**
   * Gets all completed batch IDs
   */
  getCompletedBatchIds(): string[] {
    return Array.from(this.completedBatches.keys())
  }

  /**
   * Gets current batch status
   */
  getCurrentBatchStatus(): {
    readingCount: number
    timeRemaining: number
    deviceCount: number
  } {
    const timeRemaining = this.batchTimer
      ? this.maxBatchTimeMs - (Date.now() - this.getBatchStartTime())
      : 0

    return {
      readingCount: this.currentBatch.length,
      timeRemaining: Math.max(0, timeRemaining),
      deviceCount: this.getUniqueDeviceCount(this.currentBatch)
    }
  }

  /**
   * Clears old batches to free memory
   * In production, you might want to store these in a database
   */
  clearOldBatches(keepCount: number = 10): void {
    const batchIds = Array.from(this.completedBatches.keys())

    if (batchIds.length <= keepCount) {
      return
    }

    // Sort by timestamp (newest first) and remove oldest
    const sortedBatches = batchIds
      .map(id => ({ id, timestamp: this.completedBatches.get(id)!.metadata.timestamp }))
      .sort((a, b) => b.timestamp - a.timestamp)

    const toDelete = sortedBatches.slice(keepCount)

    for (const { id } of toDelete) {
      this.completedBatches.delete(id)
    }
  }

  /**
   * Cleans up resources
   */
  destroy(): void {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer)
      this.batchTimer = null
    }
    this.completedBatches.clear()
    this.currentBatch = []
  }

  /**
   * Validates a sensor reading for correctness
   */
  private isValidReading(reading: SensorReading): boolean {
    return (
      typeof reading.deviceId === 'string' && reading.deviceId.length > 0 &&
      typeof reading.timestamp === 'number' && reading.timestamp > 0 &&
      typeof reading.sensorType === 'string' && reading.sensorType.length > 0 &&
      typeof reading.value === 'number' && !isNaN(reading.value) &&
      typeof reading.unit === 'string' && reading.unit.length > 0 &&
      typeof reading.sequence === 'number' && reading.sequence >= 0
    )
  }

  /**
   * Counts unique devices in a batch
   */
  private getUniqueDeviceCount(readings: SensorReading[]): number {
    const deviceIds = new Set(readings.map(r => r.deviceId))
    return deviceIds.size
  }

  /**
   * Gets the start time of the current batch
   */
  private getBatchStartTime(): number {
    return this.currentBatch.length > 0 ? this.currentBatch[0].timestamp : Date.now()
  }

  /**
   * Starts the batch timeout timer
   */
  private startBatchTimer(): void {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer)
    }

    this.batchTimer = setTimeout(() => {
      this.processBatch()
    }, this.maxBatchTimeMs)
  }
}