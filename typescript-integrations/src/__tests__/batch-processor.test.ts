/**
 * Tests for Batch Processor
 */

import { BatchProcessor } from '../utils/batch-processor'
import type { SensorReading, BatchMetadata } from '../types'

describe('BatchProcessor', () => {
  const createSampleReading = (deviceId: string, sequence: number, value: number = 23.5): SensorReading => ({
    deviceId,
    timestamp: Date.now(),
    sensorType: 'temperature',
    value,
    unit: '°C',
    sequence
  })

  describe('constructor', () => {
    it('should create processor with default settings', () => {
      const processor = new BatchProcessor()
      expect(processor.getCurrentBatchStatus().readingCount).toBe(0)
    })

    it('should create processor with custom settings', () => {
      const processor = new BatchProcessor(50, 300000) // 50 readings, 5 minutes
      expect(processor.getCurrentBatchStatus().readingCount).toBe(0)
    })

    it('should call callback when provided', (done) => {
      const processor = new BatchProcessor(2, 60000, (metadata: BatchMetadata) => {
        expect(metadata.readingCount).toBe(2)
        processor.destroy()
        done()
      })

      processor.addReading(createSampleReading('device-1', 1))
      processor.addReading(createSampleReading('device-2', 2))
    })
  })

  describe('addReading', () => {
    let processor: BatchProcessor

    beforeEach(() => {
      processor = new BatchProcessor(3, 60000)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should add valid reading to batch', () => {
      processor.addReading(createSampleReading('device-1', 1))
      expect(processor.getCurrentBatchStatus().readingCount).toBe(1)
    })

    it('should reject invalid readings', () => {
      const invalidReading = {
        deviceId: '',
        timestamp: -1,
        sensorType: '',
        value: NaN,
        unit: '',
        sequence: -1
      } as SensorReading

      expect(() => processor.addReading(invalidReading))
        .toThrow('Invalid sensor reading provided')
    })

    it('should auto-process batch when size limit reached', () => {
      processor.addReading(createSampleReading('device-1', 1))
      processor.addReading(createSampleReading('device-2', 2))
      processor.addReading(createSampleReading('device-3', 3)) // Should trigger processing

      expect(processor.getCurrentBatchStatus().readingCount).toBe(0)
      expect(processor.getCompletedBatchIds()).toHaveLength(1)
    })

    it('should track unique devices correctly', () => {
      // Use large batch size to prevent auto-processing
      const largeProcessor = new BatchProcessor(100, 60000)

      largeProcessor.addReading(createSampleReading('device-1', 1))
      largeProcessor.addReading(createSampleReading('device-1', 2)) // Same device
      largeProcessor.addReading(createSampleReading('device-2', 3)) // Different device

      const status = largeProcessor.getCurrentBatchStatus()
      expect(status.readingCount).toBe(3)
      expect(status.deviceCount).toBe(2)

      largeProcessor.destroy()
    })
  })

  describe('processBatch', () => {
    let processor: BatchProcessor

    beforeEach(() => {
      processor = new BatchProcessor(10, 60000)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should process current batch and return metadata', () => {
      processor.addReading(createSampleReading('device-1', 1))
      processor.addReading(createSampleReading('device-2', 2))

      const metadata = processor.processBatch()

      expect(metadata).not.toBeNull()
      expect(metadata!.readingCount).toBe(2)
      expect(metadata!.deviceCount).toBe(2)
      expect(metadata!.merkleRoot).toBeTruthy()
      expect(processor.getCurrentBatchStatus().readingCount).toBe(0)
    })

    it('should return null for empty batch', () => {
      const metadata = processor.processBatch()
      expect(metadata).toBeNull()
    })

    it('should generate unique batch IDs', async () => {
      // First batch
      processor.addReading(createSampleReading('device-1', 1))
      const metadata1 = processor.processBatch()

      // Wait a bit to ensure different timestamp
      await new Promise(resolve => setTimeout(resolve, 10))

      // Second batch
      processor.addReading(createSampleReading('device-2', 2))
      const metadata2 = processor.processBatch()

      expect(metadata1!.batchId).not.toBe(metadata2!.batchId)
    })
  })

  describe('generateProof', () => {
    let processor: BatchProcessor

    beforeEach(() => {
      processor = new BatchProcessor(10, 60000)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should generate proof for reading in completed batch', () => {
      const reading = createSampleReading('device-1', 1)
      processor.addReading(reading)
      processor.addReading(createSampleReading('device-2', 2))

      const metadata = processor.processBatch()!
      const proof = processor.generateProof(reading, metadata.batchId)

      expect(proof.leaf).toBeTruthy()
      expect(proof.proofPath).toBeInstanceOf(Array)
      expect(proof.root).toBe(metadata.merkleRoot)
    })

    it('should throw error for non-existent batch', () => {
      const reading = createSampleReading('device-1', 1)

      expect(() => processor.generateProof(reading, 'non-existent-batch'))
        .toThrow('Batch non-existent-batch not found')
    })

    it('should throw error for reading not in batch', () => {
      const reading1 = createSampleReading('device-1', 1)
      const reading2 = createSampleReading('device-2', 2)

      processor.addReading(reading1)
      const metadata = processor.processBatch()!

      expect(() => processor.generateProof(reading2, metadata.batchId))
        .toThrow('Reading not found in tree')
    })
  })

  describe('batch timing', () => {
    it('should process batch after timeout', (done) => {
      const processor = new BatchProcessor(10, 100, (metadata: BatchMetadata) => {
        expect(metadata.readingCount).toBe(1)
        processor.destroy()
        done()
      })

      processor.addReading(createSampleReading('device-1', 1))
      // Should auto-process after 100ms
    }, 1000)

    it('should cancel timeout when manually processed', (done) => {
      const processor = new BatchProcessor(10, 200)

      processor.addReading(createSampleReading('device-1', 1))

      // Manual process should cancel timer
      const metadata = processor.processBatch()
      expect(metadata!.readingCount).toBe(1)

      // Wait longer than timeout to ensure it doesn't fire
      setTimeout(() => {
        expect(processor.getCompletedBatchIds()).toHaveLength(1) // Still just one
        processor.destroy()
        done()
      }, 300)
    })
  })

  describe('memory management', () => {
    let processor: BatchProcessor

    beforeEach(() => {
      processor = new BatchProcessor(1, 60000)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should clear old batches', () => {
      // Create multiple batches manually without auto-processing
      for (let i = 0; i < 5; i++) {
        processor.addReading(createSampleReading(`device-${i}`, i))
        // Force process each individual reading as a batch
        processor.processBatch()
      }

      expect(processor.getCompletedBatchIds()).toHaveLength(5)

      // Keep only 2 newest batches
      processor.clearOldBatches(2)
      expect(processor.getCompletedBatchIds()).toHaveLength(2)
    })

    it('should not clear if under limit', () => {
      processor.addReading(createSampleReading('device-1', 1))
      processor.processBatch()

      processor.clearOldBatches(10)
      expect(processor.getCompletedBatchIds()).toHaveLength(1)
    })
  })

  describe('getBatchMetadata', () => {
    let processor: BatchProcessor

    beforeEach(() => {
      processor = new BatchProcessor(10, 60000)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should return metadata for existing batch', () => {
      processor.addReading(createSampleReading('device-1', 1))
      const originalMetadata = processor.processBatch()!

      const retrievedMetadata = processor.getBatchMetadata(originalMetadata.batchId)
      expect(retrievedMetadata).toEqual(originalMetadata)
    })

    it('should return null for non-existent batch', () => {
      const metadata = processor.getBatchMetadata('non-existent')
      expect(metadata).toBeNull()
    })
  })

  describe('getCurrentBatchStatus', () => {
    let processor: BatchProcessor

    beforeEach(() => {
      processor = new BatchProcessor(10, 60000)
    })

    afterEach(() => {
      processor.destroy()
    })

    it('should report current batch status', () => {
      processor.addReading(createSampleReading('device-1', 1))
      processor.addReading(createSampleReading('device-2', 2))

      const status = processor.getCurrentBatchStatus()
      expect(status.readingCount).toBe(2)
      expect(status.deviceCount).toBe(2)
      expect(status.timeRemaining).toBeGreaterThan(0)
    })

    it('should report zero for empty batch', () => {
      const status = processor.getCurrentBatchStatus()
      expect(status.readingCount).toBe(0)
      expect(status.deviceCount).toBe(0)
      expect(status.timeRemaining).toBe(0)
    })
  })
})