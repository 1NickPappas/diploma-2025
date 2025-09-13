/**
 * IoT Health Sui TypeScript Integrations
 *
 * This package provides TypeScript utilities and SDK integrations
 * for connecting frontend applications with Sui smart contracts
 * and Web3 services in the IoT Health ecosystem.
 */

// Core utilities
export * from './utils'

// Types and interfaces
export * from './types'

// Merkle tree utilities for privacy-preserving IoT data verification
export { MerkleTree } from './utils/merkle-tree'
export { DeviceProcessor } from './utils/device-processor'
export * from './utils/crypto'

// SDK integrations (to be added)
// export * from './sui'
// export * from './wallet'

// Main entry point
export const version = '1.0.0'