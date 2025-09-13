# TypeScript Integrations

TypeScript package for IoT Health Sui Web3 functionality and privacy-preserving blockchain interactions using Merkle trees.

## Overview

Reusable TypeScript utilities for creating privacy-preserving IoT data verification systems. Features a complete Merkle tree implementation that allows storing cryptographic proofs on the Sui blockchain while keeping sensitive sensor data private.

## Key Features

🔐 **Privacy-Preserving**: Sensor data never stored on blockchain - only cryptographic root hashes
🛡️ **Tamper Detection**: Any modification to historical data is cryptographically detectable
⚡ **Cost Efficient**: Batch processing reduces blockchain transactions by 100x
🔍 **Selective Disclosure**: Prove specific readings without revealing others
🏥 **Compliance Ready**: Perfect for medical, industrial, and regulated IoT applications

## Setup

```bash
pnpm install
pnpm build
pnpm test
pnpm demo  # See it in action!
```

## Scripts

- `pnpm build` - Build distribution files
- `pnpm dev` - Watch mode for development
- `pnpm test` - Run Jest tests (55 tests)
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:coverage` - Run tests with coverage report (97%+ coverage)
- `pnpm typecheck` - Type checking without emit
- `pnpm demo` - Run interactive Merkle tree demo
- `pnpm check-all` - Run all checks (typecheck + build + test + coverage)
- `pnpm clean` - Remove dist directory

## Quick Start

```typescript
import { BatchProcessor, MerkleTree } from '@iot-health-sui/integrations'

// 1. Create batch processor for real-time IoT data
const processor = new BatchProcessor(
  100,    // Batch size (readings)
  600000, // Timeout (10 minutes)
  (metadata) => {
    // Store only this metadata on Sui blockchain
    console.log('Batch ready:', metadata.merkleRoot)
  }
)

// 2. Add IoT sensor readings
processor.addReading({
  deviceId: 'heart-monitor-001',
  timestamp: Date.now(),
  sensorType: 'heart_rate',
  value: 72,
  unit: 'bpm',
  sequence: 1
})

// 3. Generate cryptographic proof for specific reading
const proof = processor.generateProof(reading, batchId)

// 4. Verify proof (can be done by anyone with the proof)
const isValid = MerkleTree.verifyProof(reading, proof)
```

## Architecture

### Core Components

**MerkleTree** - Cryptographic tree structure for data integrity
```typescript
const tree = new MerkleTree(sensorReadings)
const rootHash = tree.getRootHash() // Store this on blockchain
const proof = tree.generateProof(specificReading) // For later verification
```

**BatchProcessor** - Real-time IoT data collection and batching
```typescript
const processor = new BatchProcessor(batchSize, timeoutMs, onBatchReady)
processor.addReading(sensorData) // Automatically batches and processes
```

**Crypto Utilities** - Secure hashing with attack prevention
```typescript
import { hashLeaf, hashInternal, generateBatchId } from './utils/crypto'
```

### Privacy Model

```
IoT Devices → BatchProcessor → MerkleTree → Sui Blockchain
    ↓              ↓              ↓            ↓
 Raw Data      Batching     Root Hash     Public Record
(Private)     (Private)     (Public)      (Immutable)
```

1. **Raw sensor data** stays private (never on blockchain)
2. **Batch processing** groups readings for efficiency
3. **Root hash** provides cryptographic integrity proof
4. **Selective proofs** allow verification without data exposure

## Use Cases

### 🏥 Healthcare IoT
```typescript
// Patient monitoring with regulatory compliance
const patientData = {
  deviceId: 'patient-001-heart',
  sensorType: 'heart_rate',
  value: 72, // Private - never on blockchain
  // ... other fields
}

// Only Merkle root goes on Sui blockchain
// Regulators can verify specific readings with proofs
```

### 🏭 Industrial IoT
```typescript
// Manufacturing sensors with trade secret protection
const factoryData = {
  deviceId: 'pressure-sensor-A1',
  sensorType: 'pressure',
  value: 150.5, // Trade secret - stays private
  // ... other fields
}

// Prove data integrity without revealing process parameters
```

### 🚗 Vehicle Telemetry
```typescript
// Car sensor data with manufacturer confidentiality
const vehicleData = {
  deviceId: 'engine-temp-001',
  sensorType: 'temperature',
  value: 85.2, // Confidential - not exposed
  // ... other fields
}

// Insurance verification without revealing proprietary data
```

## Structure

```
src/
├── index.ts                 # Main exports
├── demo.ts                  # Interactive demo
├── types/
│   └── index.ts            # TypeScript interfaces with detailed comments
├── utils/
│   ├── crypto.ts           # Secure hashing utilities
│   ├── merkle-tree.ts      # Core Merkle tree implementation
│   └── batch-processor.ts  # Real-time IoT data batching
└── __tests__/              # Comprehensive test suite (55 tests)
    ├── crypto.test.ts
    ├── merkle-tree.test.ts
    └── batch-processor.test.ts
```

## Integration with Vercel

Code from this package is designed for copy-paste integration into Vercel applications:

1. **Build the package**: `pnpm build`
2. **Copy from `dist/`**: Choose ESM (`.mjs`) or CommonJS (`.js`) format
3. **Import in your Vercel app**: Use the distribution files
4. **Deploy**: Fully compatible with Next.js and Vercel deployment

## Blockchain Integration

### On Sui Blockchain (Public)
```move
// Only store batch metadata - no sensitive data
struct BatchMetadata has key, store {
    batch_id: String,
    timestamp: u64,
    device_count: u64,
    reading_count: u64,
    merkle_root: String  // 🔑 Key: only this hash on blockchain
}
```

### Off-Chain (Private)
- Raw sensor readings
- Individual device data
- Processing logic
- Business intelligence

### Cost Savings
- **Before**: 1000 readings = 1000 transactions
- **After**: 1000 readings = 1 transaction (100x reduction!)

## Security Features

✅ **Second Preimage Attack Prevention** - Leaf/internal node prefixes
✅ **Tamper Detection** - Any data modification changes root hash
✅ **Replay Attack Prevention** - Sequence numbers in readings
✅ **Unique Batch IDs** - Cryptographically secure randomness
✅ **Memory Safety** - Automatic cleanup of old batches