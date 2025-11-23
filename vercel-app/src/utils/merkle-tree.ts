/**
 * Merkle Tree implementation for IoT sensor data privacy and verification
 */

import type { SensorReading, MerkleNode, MerkleProof, VerificationResult } from '../types/sensor-reading'
import { hashLeaf, hashInternal, serializeReading } from './crypto'

export class MerkleTree {
  private root: MerkleNode | null = null
  private leaves: MerkleNode[] = []

  /**
   * Constructs a Merkle tree from sensor readings
   * Each reading becomes a leaf node in the tree
   */
  constructor(readings: SensorReading[]) {
    if (readings.length === 0) {
      throw new Error('Cannot create Merkle tree with empty readings array')
    }

    this.buildTree(readings)
  }

  /**
   * Gets the root hash of the tree
   * This is what gets stored on the blockchain
   */
  getRootHash(): string {
    if (!this.root) {
      throw new Error('Tree not properly initialized')
    }
    return this.root.hash
  }

  /**
   * Generates a cryptographic proof for a specific reading
   * The proof allows verification without revealing other readings
   */
  generateProof(reading: SensorReading): MerkleProof {
    const leafHash = hashLeaf(reading)
    const leafIndex = this.leaves.findIndex(leaf => leaf.hash === leafHash)

    if (leafIndex === -1) {
      throw new Error('Reading not found in tree')
    }

    const proofPath: MerkleProof['proofPath'] = []
    let currentIndex = leafIndex
    let currentLevelNodes = [...this.leaves]

    // Build proof path from leaf to root
    while (currentLevelNodes.length > 1) {
      const isRightNode = currentIndex % 2 === 1
      const siblingIndex = isRightNode ? currentIndex - 1 : currentIndex + 1

      if (siblingIndex < currentLevelNodes.length) {
        proofPath.push({
          hash: currentLevelNodes[siblingIndex].hash,
          direction: isRightNode ? 'left' : 'right'
        })
      }

      // Move to next level
      currentLevelNodes = this.buildNextLevel(currentLevelNodes)
      currentIndex = Math.floor(currentIndex / 2)
    }

    return {
      leaf: leafHash,
      proofPath,
      root: this.getRootHash(),
      deviceId: reading.deviceId
    }
  }

  /**
   * Verifies a proof against a specific reading
   * Returns true if the reading was part of the original batch
   */
  static verifyProof(reading: SensorReading, proof: MerkleProof): VerificationResult {
    try {
      const expectedLeafHash = hashLeaf(reading)

      if (proof.leaf !== expectedLeafHash) {
        return {
          isValid: false,
          error: 'Proof leaf hash does not match reading'
        }
      }

      // Reconstruct root hash using proof path
      let computedHash = proof.leaf

      for (const step of proof.proofPath) {
        if (step.direction === 'left') {
          computedHash = hashInternal(step.hash, computedHash)
        } else {
          computedHash = hashInternal(computedHash, step.hash)
        }
      }

      const isValid = computedHash === proof.root

      return {
        isValid,
        computedRoot: computedHash,
        error: isValid ? undefined : 'Computed root does not match proof root'
      }
    } catch (error) {
      return {
        isValid: false,
        error: `Verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    }
  }

  /**
   * Gets the total number of leaves (readings) in the tree
   */
  getLeafCount(): number {
    return this.leaves.length
  }

  /**
   * Builds the complete tree structure from readings
   */
  private buildTree(readings: SensorReading[]): void {
    // Create leaf nodes
    this.leaves = readings.map((reading, index) => ({
      hash: hashLeaf(reading),
      data: serializeReading(reading),
      index
    }))

    // Build tree bottom-up
    let currentLevel = [...this.leaves]

    while (currentLevel.length > 1) {
      currentLevel = this.buildNextLevel(currentLevel)
    }

    this.root = currentLevel[0]
  }

  /**
   * Builds the next level of the tree by pairing and hashing nodes
   */
  private buildNextLevel(currentLevel: MerkleNode[]): MerkleNode[] {
    const nextLevel: MerkleNode[] = []

    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i]
      const right = currentLevel[i + 1]

      if (right) {
        // Pair of nodes
        const hash = hashInternal(left.hash, right.hash)
        nextLevel.push({ hash, left, right })
      } else {
        // Odd number of nodes - promote the last node
        // In a production system, you might want to duplicate the node instead
        nextLevel.push(left)
      }
    }

    return nextLevel
  }
}