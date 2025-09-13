/**
 * Tests for Merkle Tree implementation
 */

import { MerkleTree } from '../utils/merkle-tree'
import type { SensorReading } from '../types'

describe('MerkleTree', () => {
  const createSampleReadings = (count: number): SensorReading[] => {
    return Array.from({ length: count }, (_, i) => ({
      deviceId: `device-${String(i + 1).padStart(3, '0')}`,
      timestamp: 1640995200000 + i * 1000,
      sensorType: 'temperature',
      value: 20 + i,
      unit: '°C',
      sequence: i + 1
    }))
  }

  describe('constructor', () => {
    it('should create tree with single reading', () => {
      const readings = createSampleReadings(1)
      const tree = new MerkleTree(readings)

      expect(tree.getRootHash()).toBeTruthy()
      expect(tree.getLeafCount()).toBe(1)
    })

    it('should create tree with multiple readings', () => {
      const readings = createSampleReadings(4)
      const tree = new MerkleTree(readings)

      expect(tree.getRootHash()).toBeTruthy()
      expect(tree.getLeafCount()).toBe(4)
    })

    it('should throw error with empty readings array', () => {
      expect(() => new MerkleTree([])).toThrow('Cannot create Merkle tree with empty readings array')
    })

    it('should handle odd number of readings', () => {
      const readings = createSampleReadings(5)
      const tree = new MerkleTree(readings)

      expect(tree.getRootHash()).toBeTruthy()
      expect(tree.getLeafCount()).toBe(5)
    })
  })

  describe('getRootHash', () => {
    it('should return consistent root hash for same readings', () => {
      const readings = createSampleReadings(3)
      const tree1 = new MerkleTree(readings)
      const tree2 = new MerkleTree(readings)

      expect(tree1.getRootHash()).toBe(tree2.getRootHash())
    })

    it('should return different root hash for different readings', () => {
      const readings1 = createSampleReadings(3)
      const readings2 = createSampleReadings(4)

      const tree1 = new MerkleTree(readings1)
      const tree2 = new MerkleTree(readings2)

      expect(tree1.getRootHash()).not.toBe(tree2.getRootHash())
    })

    it('should change when any reading changes', () => {
      const readings = createSampleReadings(3)
      const modifiedReadings = [...readings]
      modifiedReadings[1] = { ...modifiedReadings[1], value: 999 }

      const tree1 = new MerkleTree(readings)
      const tree2 = new MerkleTree(modifiedReadings)

      expect(tree1.getRootHash()).not.toBe(tree2.getRootHash())
    })
  })

  describe('generateProof', () => {
    const readings = createSampleReadings(4)
    const tree = new MerkleTree(readings)

    it('should generate proof for existing reading', () => {
      const proof = tree.generateProof(readings[0])

      expect(proof.leaf).toBeTruthy()
      expect(proof.proofPath).toBeInstanceOf(Array)
      expect(proof.root).toBe(tree.getRootHash())
    })

    it('should throw error for non-existent reading', () => {
      const nonExistentReading: SensorReading = {
        deviceId: 'non-existent',
        timestamp: 9999999999999,
        sensorType: 'fake',
        value: -1,
        unit: 'invalid',
        sequence: -1
      }

      expect(() => tree.generateProof(nonExistentReading))
        .toThrow('Reading not found in tree')
    })

    it('should generate different proofs for different readings', () => {
      const proof1 = tree.generateProof(readings[0])
      const proof2 = tree.generateProof(readings[1])

      expect(proof1.leaf).not.toBe(proof2.leaf)
      expect(proof1.proofPath).not.toEqual(proof2.proofPath)
      expect(proof1.root).toBe(proof2.root) // Same root
    })
  })

  describe('verifyProof', () => {
    const readings = createSampleReadings(4)
    const tree = new MerkleTree(readings)

    it('should verify valid proof', () => {
      const reading = readings[0]
      const proof = tree.generateProof(reading)
      const result = MerkleTree.verifyProof(reading, proof)

      expect(result.isValid).toBe(true)
      expect(result.error).toBeUndefined()
      expect(result.computedRoot).toBe(tree.getRootHash())
    })

    it('should reject proof for wrong reading', () => {
      const reading = readings[0]
      const wrongReading = { ...reading, value: 999 }
      const proof = tree.generateProof(reading)
      const result = MerkleTree.verifyProof(wrongReading, proof)

      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Proof leaf hash does not match reading')
    })

    it('should reject tampered proof', () => {
      const reading = readings[0]
      const proof = tree.generateProof(reading)

      // Tamper with proof path
      const tamperedProof = {
        ...proof,
        proofPath: [...proof.proofPath]
      }
      if (tamperedProof.proofPath.length > 0) {
        tamperedProof.proofPath[0] = {
          ...tamperedProof.proofPath[0],
          hash: 'f'.repeat(64)
        }
      }

      const result = MerkleTree.verifyProof(reading, tamperedProof)
      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Computed root does not match proof root')
    })

    it('should handle malformed proof gracefully', () => {
      const reading = readings[0]
      const malformedProof = {
        leaf: 'invalid',
        proofPath: [],
        root: 'invalid'
      }

      const result = MerkleTree.verifyProof(reading, malformedProof)
      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Proof leaf hash does not match reading')
    })
  })

  describe('integration tests', () => {
    it('should work end-to-end for all readings in tree', () => {
      const readings = createSampleReadings(8)
      const tree = new MerkleTree(readings)

      // Verify all readings
      for (const reading of readings) {
        const proof = tree.generateProof(reading)
        const result = MerkleTree.verifyProof(reading, proof)

        expect(result.isValid).toBe(true)
        expect(result.computedRoot).toBe(tree.getRootHash())
      }
    })

    it('should detect tampering in batch', () => {
      const readings = createSampleReadings(4)
      const tree = new MerkleTree(readings)
      const originalRoot = tree.getRootHash()

      // Create tampered batch
      const tamperedReadings = [...readings]
      tamperedReadings[2] = { ...tamperedReadings[2], value: 999 }
      const tamperedTree = new MerkleTree(tamperedReadings)

      expect(tamperedTree.getRootHash()).not.toBe(originalRoot)
    })

    it('should maintain proof validity across different tree sizes', () => {
      for (let size = 1; size <= 16; size++) {
        const readings = createSampleReadings(size)
        const tree = new MerkleTree(readings)

        // Test middle reading
        const middleIndex = Math.floor(size / 2)
        const reading = readings[middleIndex]
        const proof = tree.generateProof(reading)
        const result = MerkleTree.verifyProof(reading, proof)

        expect(result.isValid).toBe(true)
      }
    })
  })
})