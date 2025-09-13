/**
 * Device processor for single IoT device with multiple sensors
 * Collects sensor readings every 10 seconds and creates Merkle trees every 10 minutes
 */

import type {
  SensorReading,
  DeviceSnapshot,
  DeviceConfig,
  DeviceBatchMetadata,
  MerkleProof,
  DeviceStatus
} from '../types'
import { MerkleTree } from './merkle-tree'
import { generateDeviceBatchId } from './crypto'

export class DeviceProcessor {
  private deviceConfig: DeviceConfig
  private currentBatch: SensorReading[] = []
  private sensorSequences: Map<string, number> = new Map()
  private dataCollectionTimer: NodeJS.Timeout | null = null
  private batchProcessingTimer: NodeJS.Timeout | null = null
  private completedBatches: Map<string, { tree: MerkleTree; metadata: DeviceBatchMetadata }> = new Map()
  private isActive: boolean = false
  private batchStartTime: number = 0
  private totalBatchesProcessed: number = 0
  private lastBatchMetadata: DeviceBatchMetadata | null = null

  constructor(
    deviceConfig: DeviceConfig,
    private readonly onBatchReady?: (metadata: DeviceBatchMetadata) => void,
    private readonly onSensorData?: (snapshot: DeviceSnapshot) => void
  ) {
    this.deviceConfig = {
      ...deviceConfig,
      readingIntervalMs: deviceConfig.readingIntervalMs || 10000,  // 10 seconds default
      batchIntervalMs: deviceConfig.batchIntervalMs || 600000,     // 10 minutes default
      mockTimers: deviceConfig.mockTimers || false                // Use real timers by default
    }

    // Initialize sensor sequences
    this.deviceConfig.sensorTypes.forEach(sensorType => {
      this.sensorSequences.set(sensorType, 0)
    })
  }

  /**
   * Starts the device data collection process
   * Collects sensor data every 10 seconds, processes batches every 10 minutes
   */
  start(): void {
    if (this.isActive) {
      throw new Error('Device processor is already active')
    }

    this.isActive = true
    this.batchStartTime = Date.now()

    console.log(`📡 Starting device ${this.deviceConfig.deviceId} with ${this.deviceConfig.sensorTypes.length} sensors`)

    // Start data collection timer (every 10 seconds)
    this.startDataCollection()

    // Start batch processing timer (every 10 minutes)
    this.startBatchProcessing()
  }

  /**
   * Stops the device data collection process
   */
  stop(): void {
    if (!this.isActive) {
      return
    }

    console.log(`🛑 Stopping device ${this.deviceConfig.deviceId}`)

    this.isActive = false

    if (this.dataCollectionTimer) {
      clearInterval(this.dataCollectionTimer)
      this.dataCollectionTimer = null
    }

    if (this.batchProcessingTimer) {
      clearInterval(this.batchProcessingTimer)
      this.batchProcessingTimer = null
    }
  }

  /**
   * Manually processes the current batch (useful for testing)
   */
  processBatch(): DeviceBatchMetadata | null {
    if (this.currentBatch.length === 0) {
      return null
    }

    console.log(`📦 Processing batch for device ${this.deviceConfig.deviceId} with ${this.currentBatch.length} readings`)

    // Create Merkle tree for the batch
    const tree = new MerkleTree([...this.currentBatch])
    const timestamp = Date.now()

    // Generate metadata for blockchain submission
    const metadata: DeviceBatchMetadata = {
      batchId: generateDeviceBatchId(this.deviceConfig.deviceId, timestamp, this.currentBatch.length),
      deviceId: this.deviceConfig.deviceId,
      timestamp,
      sensorCount: this.deviceConfig.sensorTypes.length,
      readingCount: this.currentBatch.length,
      merkleRoot: tree.getRootHash(),
      batchStartTime: this.batchStartTime,
      batchEndTime: timestamp
    }

    // Store completed batch for proof generation
    this.completedBatches.set(metadata.batchId, { tree, metadata })
    this.lastBatchMetadata = metadata
    this.totalBatchesProcessed++

    // Clear current batch and restart timing
    this.currentBatch = []
    this.batchStartTime = timestamp

    // Notify callback
    this.onBatchReady?.(metadata)

    return metadata
  }

  /**
   * Generates a proof for a specific reading in a completed batch
   */
  generateProof(reading: SensorReading, batchId: string): MerkleProof {
    const batch = this.completedBatches.get(batchId)

    if (!batch) {
      throw new Error(`Batch ${batchId} not found for device ${this.deviceConfig.deviceId}`)
    }

    const proof = batch.tree.generateProof(reading)
    return {
      ...proof,
      deviceId: this.deviceConfig.deviceId
    }
  }

  /**
   * Gets the current device status
   */
  getDeviceStatus(): DeviceStatus {
    const now = Date.now()
    const nextBatchTime = this.batchStartTime + this.deviceConfig.batchIntervalMs

    return {
      deviceId: this.deviceConfig.deviceId,
      isActive: this.isActive,
      currentBatch: {
        readingCount: this.currentBatch.length,
        sensorCount: this.deviceConfig.sensorTypes.length,
        startTime: this.batchStartTime,
        nextBatchTime
      },
      lastBatch: this.lastBatchMetadata || undefined,
      totalBatches: this.totalBatchesProcessed
    }
  }

  /**
   * Gets metadata for a completed batch
   */
  getBatchMetadata(batchId: string): DeviceBatchMetadata | null {
    const batch = this.completedBatches.get(batchId)
    return batch?.metadata ?? null
  }

  /**
   * Gets all completed batch IDs for this device
   */
  getCompletedBatchIds(): string[] {
    return Array.from(this.completedBatches.keys())
  }

  /**
   * Simulates reading all sensors on the device at current timestamp
   */
  simulateSensorReading(customValues?: { [sensorType: string]: number }): DeviceSnapshot {
    const timestamp = Date.now()
    const readings: DeviceSnapshot['readings'] = {}

    for (const sensorType of this.deviceConfig.sensorTypes) {
      const sequence = this.sensorSequences.get(sensorType)! + 1
      this.sensorSequences.set(sensorType, sequence)

      // Use custom value or generate realistic simulated value
      const value = customValues?.[sensorType] ?? this.generateRealisticValue(sensorType)
      const unit = this.getSensorUnit(sensorType)

      readings[sensorType] = {
        value: Math.round(value * 100) / 100, // Round to 2 decimal places
        unit,
        sequence
      }

      // Add individual sensor reading to current batch
      const sensorReading: SensorReading = {
        deviceId: this.deviceConfig.deviceId,
        timestamp,
        sensorType,
        value: readings[sensorType].value,
        unit,
        sequence
      }

      this.currentBatch.push(sensorReading)
    }

    const snapshot: DeviceSnapshot = {
      deviceId: this.deviceConfig.deviceId,
      timestamp,
      readings
    }

    // Notify callback
    this.onSensorData?.(snapshot)

    return snapshot
  }

  /**
   * Clears old batches to free memory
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

    console.log(`🧹 Cleaned up ${toDelete.length} old batches for device ${this.deviceConfig.deviceId}`)
  }

  /**
   * Cleans up resources
   */
  destroy(): void {
    this.stop()
    this.completedBatches.clear()
    this.currentBatch = []
    this.sensorSequences.clear()
  }

  /**
   * Starts the data collection timer
   */
  private startDataCollection(): void {
    const collectData = () => {
      if (!this.isActive) return

      try {
        const snapshot = this.simulateSensorReading()
        console.log(`📊 Collected data from device ${this.deviceConfig.deviceId}: ${Object.keys(snapshot.readings).length} sensors`)
      } catch (error) {
        console.error(`❌ Error collecting data from device ${this.deviceConfig.deviceId}:`, error)
      }
    }

    // Collect initial data immediately
    collectData()

    // Set up recurring collection
    if (this.deviceConfig.mockTimers) {
      // For testing - don't actually set intervals, just collect data
      return
    }

    this.dataCollectionTimer = setInterval(collectData, this.deviceConfig.readingIntervalMs)
  }

  /**
   * Starts the batch processing timer
   */
  private startBatchProcessing(): void {
    if (this.deviceConfig.mockTimers) {
      // For testing - don't actually set intervals
      return
    }

    this.batchProcessingTimer = setInterval(() => {
      if (this.isActive) {
        this.processBatch()
      }
    }, this.deviceConfig.batchIntervalMs)
  }

  /**
   * Generates realistic sensor values for simulation
   */
  private generateRealisticValue(sensorType: string): number {
    const baseValues: { [key: string]: { base: number; variance: number } } = {
      temperature: { base: 23, variance: 3 },
      heart_rate: { base: 72, variance: 15 },
      blood_pressure_systolic: { base: 120, variance: 20 },
      blood_pressure_diastolic: { base: 80, variance: 15 },
      oxygen_saturation: { base: 98, variance: 2 },
      pressure: { base: 101.3, variance: 2 },
      humidity: { base: 45, variance: 15 },
      co2: { base: 400, variance: 100 }
    }

    const config = baseValues[sensorType] || { base: 50, variance: 10 }
    const variance = (Math.random() - 0.5) * 2 * config.variance
    return Math.max(0, config.base + variance)
  }

  /**
   * Gets appropriate unit for sensor type
   */
  private getSensorUnit(sensorType: string): string {
    const units: { [key: string]: string } = {
      temperature: '°C',
      heart_rate: 'bpm',
      blood_pressure_systolic: 'mmHg',
      blood_pressure_diastolic: 'mmHg',
      oxygen_saturation: '%',
      pressure: 'kPa',
      humidity: '%',
      co2: 'ppm'
    }

    return units[sensorType] || 'units'
  }
}