/**
 * Types for Merkle tree utilities
 * Used by crypto.ts and merkle-tree.ts (currently unused, reserved for Phase 3 verification)
 */

export interface SensorReading {
  deviceId: string;
  timestamp: number;
  sensorType: string;
  value: number;
  unit: string;
  sequence: number;
}

export interface MerkleNode {
  hash: string;
  left?: MerkleNode;
  right?: MerkleNode;
  data?: string;
  index?: number;
}

export interface MerkleProof {
  leaf: string;
  proofPath: Array<{ hash: string; direction: 'left' | 'right' }>;
  root: string;
  deviceId: string;
}

export interface VerificationResult {
  isValid: boolean;
  computedRoot?: string;
  error?: string;
}
