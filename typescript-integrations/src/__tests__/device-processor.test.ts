/**
 * Tests for Device Processor - single device, multi-sensor architecture
 */

import { DeviceProcessor } from '../utils/device-processor'
import type { DeviceConfig, DeviceBatchMetadata, SensorReading } from '../types'

// Mock timers for testing
jest.useFakeTimers()

describe('DeviceProcessor', () => {
  const createTestDeviceConfig = (overrides?: Partial<DeviceConfig>): DeviceConfig => ({
    deviceId: 'test-device-001',
    sensorTypes: ['temperature', 'heart_rate', 'oxygen_saturation'],
    readingIntervalMs: 10000,  // 10 seconds
    batchIntervalMs: 600000,   // 10 minutes
    mockTimers: true,          // Use mocked timers for testing
    ...overrides
  })

  describe('constructor', () => {
    it('should create processor with default config', () => {
      const config = createTestDeviceConfig()
      const processor = new DeviceProcessor(config)

      const status = processor.getDeviceStatus()
      expect(status.deviceId).toBe('test-device-001')
      expect(status.isActive).toBe(false)
      expect(status.currentBatch.sensorCount).toBe(3)

      processor.destroy()
    })

    it('should initialize sensor sequences', () => {
      const config = createTestDeviceConfig()
      const processor = new DeviceProcessor(config)

      // Simulate sensor reading to check sequences
      const snapshot = processor.simulateSensorReading()

      expect(snapshot.readings.temperature.sequence).toBe(1)
      expect(snapshot.readings.heart_rate.sequence).toBe(1)
      expect(snapshot.readings.oxygen_saturation.sequence).toBe(1)

      processor.destroy()
    })

    it('should call callbacks when provided', (done) => {
      const config = createTestDeviceConfig()
      let batchCallbackCalled = false
      let sensorDataCallbackCalled = false

      const processor = new DeviceProcessor(
        config,
        (metadata: DeviceBatchMetadata) => {
          expect(metadata.deviceId).toBe('test-device-001')
          batchCallbackCalled = true
        },
        (snapshot) => {
          expect(snapshot.deviceId).toBe('test-device-001')
          expect(Object.keys(snapshot.readings)).toHaveLength(3)
          sensorDataCallbackCalled = true
        }
      )

      // Simulate some readings and process batch
      processor.simulateSensorReading()
      processor.simulateSensorReading()
      processor.processBatch()

      expect(batchCallbackCalled).toBe(true)
      expect(sensorDataCallbackCalled).toBe(true)

      processor.destroy()
      done()
    })
  })

  describe('simulateSensorReading', () => {
    let processor: DeviceProcessor

    beforeEach(() => {
      const config = createTestDeviceConfig()
      processor = new DeviceProcessor(config)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should generate readings for all sensor types', () => {
      const snapshot = processor.simulateSensorReading()

      expect(snapshot.deviceId).toBe('test-device-001')
      expect(Object.keys(snapshot.readings)).toEqual(['temperature', 'heart_rate', 'oxygen_saturation'])

      expect(snapshot.readings.temperature.unit).toBe('°C')
      expect(snapshot.readings.heart_rate.unit).toBe('bpm')
      expect(snapshot.readings.oxygen_saturation.unit).toBe('%')
    })

    it('should increment sequence numbers', () => {
      const snapshot1 = processor.simulateSensorReading()
      const snapshot2 = processor.simulateSensorReading()

      expect(snapshot2.readings.temperature.sequence).toBe(2)
      expect(snapshot2.readings.heart_rate.sequence).toBe(2)
      expect(snapshot2.readings.oxygen_saturation.sequence).toBe(2)
    })

    it('should accept custom values', () => {
      const customValues = {
        temperature: 25.5,
        heart_rate: 80,
        oxygen_saturation: 99
      }

      const snapshot = processor.simulateSensorReading(customValues)

      expect(snapshot.readings.temperature.value).toBe(25.5)
      expect(snapshot.readings.heart_rate.value).toBe(80)
      expect(snapshot.readings.oxygen_saturation.value).toBe(99)
    })

    it('should generate realistic values when no custom values provided', () => {
      const snapshot = processor.simulateSensorReading()

      // Temperature should be around 23°C ± 3
      expect(snapshot.readings.temperature.value).toBeGreaterThan(18)
      expect(snapshot.readings.temperature.value).toBeLessThan(28)

      // Heart rate should be around 72 ± 15
      expect(snapshot.readings.heart_rate.value).toBeGreaterThan(50)
      expect(snapshot.readings.heart_rate.value).toBeLessThan(95)

      // Oxygen saturation should be around 98% ± 2
      expect(snapshot.readings.oxygen_saturation.value).toBeGreaterThan(95)
      expect(snapshot.readings.oxygen_saturation.value).toBeLessThan(101)
    })
  })

  describe('start and stop', () => {
    let processor: DeviceProcessor

    beforeEach(() => {
      const config = createTestDeviceConfig()
      processor = new DeviceProcessor(config)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should start and stop device processing', () => {
      expect(processor.getDeviceStatus().isActive).toBe(false)

      processor.start()
      expect(processor.getDeviceStatus().isActive).toBe(true)

      processor.stop()
      expect(processor.getDeviceStatus().isActive).toBe(false)
    })

    it('should throw error if started when already active', () => {
      processor.start()
      expect(() => processor.start()).toThrow('Device processor is already active')
    })

    it('should handle multiple stops gracefully', () => {
      processor.start()
      processor.stop()
      processor.stop() // Should not throw
    })
  })

  describe('processBatch', () => {
    let processor: DeviceProcessor

    beforeEach(() => {
      const config = createTestDeviceConfig()
      processor = new DeviceProcessor(config)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should process batch with readings', () => {
      // Generate some readings
      processor.simulateSensorReading()
      processor.simulateSensorReading()

      const metadata = processor.processBatch()

      expect(metadata).not.toBeNull()
      expect(metadata!.deviceId).toBe('test-device-001')
      expect(metadata!.sensorCount).toBe(3)
      expect(metadata!.readingCount).toBe(6) // 2 snapshots × 3 sensors
      expect(metadata!.merkleRoot).toBeTruthy()
      expect(metadata!.batchId).toBeTruthy()
    })

    it('should return null for empty batch', () => {
      const metadata = processor.processBatch()
      expect(metadata).toBeNull()
    })

    it('should clear current batch after processing', () => {
      processor.simulateSensorReading()
      expect(processor.getDeviceStatus().currentBatch.readingCount).toBe(3)

      processor.processBatch()
      expect(processor.getDeviceStatus().currentBatch.readingCount).toBe(0)
    })

    it('should store completed batch for proof generation', () => {
      processor.simulateSensorReading()
      const metadata = processor.processBatch()!

      expect(processor.getCompletedBatchIds()).toContain(metadata.batchId)
      expect(processor.getBatchMetadata(metadata.batchId)).toEqual(metadata)
    })
  })

  describe('generateProof', () => {
    let processor: DeviceProcessor
    let metadata: DeviceBatchMetadata

    beforeEach(() => {
      const config = createTestDeviceConfig()
      processor = new DeviceProcessor(config)

      // Create a batch with known readings
      processor.simulateSensorReading({ temperature: 25.0 })
      metadata = processor.processBatch()!
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should handle proof generation for non-existent reading', () => {
      // Create a reading that definitely won't exist in the batch
      const testReading: SensorReading = {
        deviceId: 'test-device-001',
        timestamp: Date.now(),
        sensorType: 'invalid-sensor',
        value: 999.0,
        unit: 'invalid',
        sequence: 999
      }

      // This should throw because the reading doesn't exist in the tree
      expect(() => processor.generateProof(testReading, metadata.batchId))
        .toThrow('Reading not found in tree')
    })

    it('should throw error for non-existent batch', () => {
      const testReading: SensorReading = {
        deviceId: 'test-device-001',
        timestamp: Date.now(),
        sensorType: 'temperature',
        value: 25.0,
        unit: '°C',
        sequence: 1
      }

      expect(() => processor.generateProof(testReading, 'non-existent-batch'))
        .toThrow('Batch non-existent-batch not found for device test-device-001')
    })
  })

  describe('getDeviceStatus', () => {
    let processor: DeviceProcessor

    beforeEach(() => {
      const config = createTestDeviceConfig()
      processor = new DeviceProcessor(config)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should return current device status', () => {
      const status = processor.getDeviceStatus()

      expect(status.deviceId).toBe('test-device-001')
      expect(status.isActive).toBe(false)
      expect(status.currentBatch.readingCount).toBe(0)
      expect(status.currentBatch.sensorCount).toBe(3)
      expect(status.totalBatches).toBe(0)
    })

    it('should update status after processing batch', () => {
      processor.simulateSensorReading()
      processor.processBatch()

      const status = processor.getDeviceStatus()
      expect(status.totalBatches).toBe(1)
      expect(status.lastBatch).toBeDefined()
      expect(status.lastBatch!.deviceId).toBe('test-device-001')
    })
  })

  describe('memory management', () => {
    let processor: DeviceProcessor

    beforeEach(() => {
      const config = createTestDeviceConfig()
      processor = new DeviceProcessor(config)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should clear old batches', () => {
      // Create multiple batches
      for (let i = 0; i < 5; i++) {
        processor.simulateSensorReading()
        processor.processBatch()
      }

      expect(processor.getCompletedBatchIds()).toHaveLength(5)

      // Keep only 2 newest batches
      processor.clearOldBatches(2)
      expect(processor.getCompletedBatchIds()).toHaveLength(2)
    })

    it('should not clear if under limit', () => {
      processor.simulateSensorReading()
      processor.processBatch()

      processor.clearOldBatches(10)
      expect(processor.getCompletedBatchIds()).toHaveLength(1)
    })
  })

  describe('integration test', () => {
    it('should handle complete device lifecycle', () => {
      const config = createTestDeviceConfig()
      const batches: DeviceBatchMetadata[] = []
      const snapshots: any[] = []

      const processor = new DeviceProcessor(
        config,
        (metadata) => batches.push(metadata),
        (snapshot) => snapshots.push(snapshot)
      )

      try {
        // Simulate 10 sensor readings manually (not using the automatic timer)
        for (let i = 0; i < 10; i++) {
          processor.simulateSensorReading()
        }

        // Now start the device to make it active
        processor.start()

        // Manually process batch (since we're using mocked timers)
        const metadata = processor.processBatch()

        // Verify results
        expect(metadata).not.toBeNull()
        expect(metadata!.readingCount).toBe(33) // 10 manual + 1 automatic snapshot × 3 sensors
        expect(snapshots).toHaveLength(11) // 10 manual + 1 automatic
        expect(batches).toHaveLength(1)

        const status = processor.getDeviceStatus()
        expect(status.totalBatches).toBe(1)
        expect(status.isActive).toBe(true)

      } finally {
        processor.destroy()
      }
    })
  })
})