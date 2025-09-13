/**
 * Tests for cryptographic utilities
 */

import {
  sha256,
  serializeReading,
  hashLeaf,
  hashInternal,
  generateDeviceBatchId
} from '../utils/crypto'
import type { SensorReading } from '../types'

describe('Crypto Utilities', () => {
  const sampleReading: SensorReading = {
    deviceId: 'device-001',
    timestamp: 1640995200000,
    sensorType: 'temperature',
    value: 23.5,
    unit: '°C',
    sequence: 1
  }

  describe('sha256', () => {
    it('should produce consistent 64-character hex hashes', () => {
      const hash = sha256('test data')
      expect(hash).toHaveLength(64)
      expect(hash).toMatch(/^[a-f0-9]+$/)
    })

    it('should produce different hashes for different inputs', () => {
      const hash1 = sha256('input1')
      const hash2 = sha256('input2')
      expect(hash1).not.toBe(hash2)
    })

    it('should produce identical hashes for identical inputs', () => {
      const hash1 = sha256('same input')
      const hash2 = sha256('same input')
      expect(hash1).toBe(hash2)
    })
  })

  describe('serializeReading', () => {
    it('should produce consistent JSON serialization', () => {
      const serialized1 = serializeReading(sampleReading)
      const serialized2 = serializeReading(sampleReading)
      expect(serialized1).toBe(serialized2)
    })

    it('should include all required fields', () => {
      const serialized = serializeReading(sampleReading)
      const parsed = JSON.parse(serialized)

      expect(parsed.deviceId).toBe(sampleReading.deviceId)
      expect(parsed.timestamp).toBe(sampleReading.timestamp)
      expect(parsed.sensorType).toBe(sampleReading.sensorType)
      expect(parsed.value).toBe(sampleReading.value)
      expect(parsed.unit).toBe(sampleReading.unit)
      expect(parsed.sequence).toBe(sampleReading.sequence)
    })

    it('should produce different serializations for different readings', () => {
      const reading2 = { ...sampleReading, value: 24.0 }
      const serialized1 = serializeReading(sampleReading)
      const serialized2 = serializeReading(reading2)
      expect(serialized1).not.toBe(serialized2)
    })
  })

  describe('hashLeaf', () => {
    it('should produce consistent hashes for identical readings', () => {
      const hash1 = hashLeaf(sampleReading)
      const hash2 = hashLeaf(sampleReading)
      expect(hash1).toBe(hash2)
    })

    it('should produce different hashes for different readings', () => {
      const reading2 = { ...sampleReading, value: 24.0 }
      const hash1 = hashLeaf(sampleReading)
      const hash2 = hashLeaf(reading2)
      expect(hash1).not.toBe(hash2)
    })

    it('should include leaf prefix to prevent attacks', () => {
      const hash = hashLeaf(sampleReading)
      const serialized = serializeReading(sampleReading)
      const directHash = sha256(serialized)
      expect(hash).not.toBe(directHash)
    })
  })

  describe('hashInternal', () => {
    const leftHash = 'a'.repeat(64)
    const rightHash = 'b'.repeat(64)

    it('should produce consistent hashes for same inputs', () => {
      const hash1 = hashInternal(leftHash, rightHash)
      const hash2 = hashInternal(leftHash, rightHash)
      expect(hash1).toBe(hash2)
    })

    it('should be order-independent (commutative)', () => {
      const hash1 = hashInternal(leftHash, rightHash)
      const hash2 = hashInternal(rightHash, leftHash)
      expect(hash1).toBe(hash2)
    })

    it('should produce different hash than individual inputs', () => {
      const hash = hashInternal(leftHash, rightHash)
      expect(hash).not.toBe(leftHash)
      expect(hash).not.toBe(rightHash)
    })

    it('should include internal prefix', () => {
      const hash = hashInternal(leftHash, rightHash)
      const directHash = sha256(leftHash + rightHash)
      expect(hash).not.toBe(directHash)
    })
  })

  describe('generateDeviceBatchId', () => {
    it('should generate different IDs for same inputs (includes randomness)', () => {
      const id1 = generateDeviceBatchId('device-001', 1640995200000, 10)
      const id2 = generateDeviceBatchId('device-001', 1640995200000, 10)
      // Should be different because of added randomness
      expect(id1).not.toBe(id2)
    })

    it('should generate different IDs for different devices', () => {
      const id1 = generateDeviceBatchId('device-001', 1640995200000, 10)
      const id2 = generateDeviceBatchId('device-002', 1640995200000, 10)

      expect(id1).not.toBe(id2)
    })

    it('should generate different IDs for different timestamps and counts', () => {
      const id1 = generateDeviceBatchId('device-001', 1640995200000, 10)
      const id2 = generateDeviceBatchId('device-001', 1640995200001, 10)
      const id3 = generateDeviceBatchId('device-001', 1640995200000, 11)

      expect(id1).not.toBe(id2)
      expect(id1).not.toBe(id3)
      expect(id2).not.toBe(id3)
    })

    it('should generate 16-character hex strings', () => {
      const id = generateDeviceBatchId('device-001', 1640995200000, 10)
      expect(id).toHaveLength(16)
      expect(id).toMatch(/^[a-f0-9]+$/)
    })

    it('should include device ID in generated hash', () => {
      const id1 = generateDeviceBatchId('device-001', 1640995200000, 10)
      const id2 = generateDeviceBatchId('device-002', 1640995200000, 10)

      // Different devices should always generate different IDs
      expect(id1).not.toBe(id2)
    })
  })
})