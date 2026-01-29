# TypeScript Integrations

TypeScript package for IoT Health Sui Web3 functionality and privacy-preserving blockchain interactions using **single-device, multi-sensor Merkle trees**.

## Overview

Reusable TypeScript utilities for creating privacy-preserving IoT data verification systems. Features a **single-device, multi-sensor architecture** with complete Merkle tree implementation that collects data every 10 seconds and creates blockchain batches every 10 minutes.

## Key Features

🔐 **Privacy-Preserving**: Sensor data never stored on blockchain - only cryptographic root hashes
⏰ **10-Second Collection**: Real-time multi-sensor data from single IoT device
⏳ **10-Minute Batching**: Cost-efficient blockchain submission intervals
🛡️ **Tamper Detection**: Any modification to historical data is cryptographically detectable
⚡ **Cost Efficient**: Single device batch processing reduces transactions by 60x per 10-minute window
🔍 **Selective Disclosure**: Prove specific readings without revealing others
🏥 **Compliance Ready**: Perfect for medical, industrial, and regulated IoT applications

## Setup

```bash
pnpm install
pnpm build
pnpm test
pnpm demo      # See basic privacy demo
pnpm demo-2    # See 60-snapshot verification demo
```

## Scripts

- `pnpm build` - Build distribution files
- `pnpm dev` - Watch mode for development
- `pnpm test` - Run Jest tests (57 tests)
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:coverage` - Run tests with coverage report (92%+ coverage)
- `pnpm typecheck` - Type checking without emit
- `pnpm demo` - Run interactive Merkle tree demo
- `pnpm demo-2` - Run 60-snapshot verification demo
- `pnpm check-all` - Run all checks (typecheck + build + test + coverage)
- `pnpm clean` - Remove dist directory
- `pnpm sync-env` - Sync env variables to `vercel-app/.env.local`

## Quick Start

```typescript
import { DeviceProcessor, MerkleTree } from '@iot-health-sui/integrations'

// 1. Create device processor for single IoT device with multiple sensors
const processor = new DeviceProcessor({
  deviceId: 'patient-room-205',
  sensorTypes: ['heart_rate', 'temperature', 'oxygen_saturation'],
  readingIntervalMs: 10000,  // Collect data every 10 seconds
  batchIntervalMs: 600000    // Submit to blockchain every 10 minutes
}, (metadata) => {
  // Store only this metadata on Sui blockchain
  console.log('Device batch ready:', metadata.merkleRoot)
})

// 2. Start device data collection
processor.start() // Automatically collects from all sensors every 10s

// 3. Manually simulate specific sensor readings (for testing)
processor.simulateSensorReading({
  heart_rate: 72,      // All sensor values stay private
  temperature: 36.5,   // Never stored on blockchain
  oxygen_saturation: 98
})

// 4. Generate cryptographic proof for specific reading
const proof = processor.generateProof(reading, batchId)

// 5. Verify proof (can be done by anyone with the proof)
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

**DeviceProcessor** - Single-device, multi-sensor data collection
```typescript
const processor = new DeviceProcessor(deviceConfig, onBatchReady, onSensorData)
processor.start() // Collects from all sensors every 10 seconds
processor.simulateSensorReading(customValues) // Manual simulation for testing
```

**Device Configuration** - Flexible sensor and timing setup
```typescript
const deviceConfig = {
  deviceId: 'patient-monitor-001',
  sensorTypes: ['heart_rate', 'temperature', 'oxygen_saturation'],
  readingIntervalMs: 10000,   // 10-second sensor readings
  batchIntervalMs: 600000,    // 10-minute blockchain submission
  mockTimers: true            // For testing without real time delays
}
```

**Crypto Utilities** - Secure hashing with attack prevention
```typescript
import { hashLeaf, hashInternal, generateDeviceBatchId } from './utils/crypto'
```

### Privacy Model

```
Single IoT Device → Multi-Sensor Collection (10s) → DeviceProcessor → MerkleTree → Sui Blockchain
       ↓                      ↓                         ↓              ↓            ↓
   Multiple Sensors       Real-time Data           Device Batch    Root Hash    Public Record
(Heart, Temp, O2, BP)      (Private)              (Private)       (Public)     (Immutable)
```

1. **Multi-sensor readings** collected every 10 seconds (private)
2. **Device-specific batching** groups 10 minutes of data for efficiency
3. **Root hash** provides cryptographic integrity proof per device
4. **Selective proofs** allow verification without data exposure
5. **Device isolation** ensures privacy boundaries between IoT devices

## Use Cases

### 🏥 Healthcare IoT
```typescript
// Single patient monitor with multiple sensors (every 10 seconds)
const patientDevice = new DeviceProcessor({
  deviceId: 'patient-room-205',
  sensorTypes: ['heart_rate', 'temperature', 'oxygen_saturation', 'blood_pressure'],
  readingIntervalMs: 10000,   // 10 seconds
  batchIntervalMs: 600000     // 10 minutes
})

// Multi-sensor snapshot (all private - never on blockchain)
const snapshot = {
  heart_rate: { value: 72, unit: 'bpm' },
  temperature: { value: 36.5, unit: '°C' },
  oxygen_saturation: { value: 98, unit: '%' },
  blood_pressure: { value: 120, unit: 'mmHg' }
}

// Only device-specific Merkle root goes on Sui blockchain
// Regulators can verify specific readings with cryptographic proofs
// 10-minute batches = 60 sensor readings → 1 blockchain transaction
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
│   └── device-processor.ts # Single-device, multi-sensor processing
└── __tests__/              # Comprehensive test suite (57 tests)
    ├── crypto.test.ts
    ├── merkle-tree.test.ts
    └── device-processor.test.ts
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
// Only store device batch metadata - no sensitive data
struct DeviceBatchMetadata has key, store {
    batch_id: String,
    device_id: String,       // Single device identifier
    timestamp: u64,
    sensor_count: u64,       // Number of sensor types on device
    reading_count: u64,      // Total readings (sensors × time intervals)
    merkle_root: String      // 🔑 Key: only this hash on blockchain
}
```

### Off-Chain (Private)
- Raw sensor readings
- Individual device data
- Processing logic
- Business intelligence

### Cost Savings (Single Device Example)
- **Before**: 60 readings (4 sensors × 15 minutes) = 60 transactions
- **After**: 60 readings = 1 transaction (60x reduction!)
- **Real Device**: Patient monitor collecting every 10s for 10min = 24 readings → 1 transaction

## Security Features

✅ **Second Preimage Attack Prevention** - Leaf/internal node prefixes
✅ **Tamper Detection** - Any data modification changes root hash
✅ **Replay Attack Prevention** - Sequence numbers in readings
✅ **Unique Batch IDs** - Cryptographically secure randomness
✅ **Memory Safety** - Automatic cleanup of old batches

## Historical Data Verification

Run `pnpm demo-2` to see a complete demonstration of:

### 🔍 **60-Snapshot Model**
- 1 device collecting data every 10 seconds for 10 minutes
- 60 snapshots × 4 sensors = 240 total sensor readings
- 1 Merkle root stored on blockchain (240:1 cost reduction)

### ✅ **Perfect Verification**
```typescript
// 1. Historical data collected (60 snapshots)
const snapshots = [...] // Retrieved from secure off-chain storage

// 2. Convert to sensor readings for Merkle tree
const readings = snapshots.flatMap(snapshot =>
  Object.entries(snapshot.readings).map(([sensorType, reading]) => ({
    deviceId: snapshot.deviceId,
    timestamp: snapshot.timestamp,
    sensorType,
    value: reading.value,
    unit: reading.unit,
    sequence: reading.sequence
  }))
)

// 3. Recreate Merkle tree from historical data
const historicalTree = new MerkleTree(readings)
const recomputedRoot = historicalTree.getRootHash()

// 4. Verify against blockchain
const blockchainRoot = "03074a480d250c7c..." // From Sui blockchain
const isValid = recomputedRoot === blockchainRoot // ✅ VALID
```

### 🔐 **Selective Proofs**
- Prove specific readings (e.g., heart rate at 3:20) without revealing other data
- Insurance verification without privacy breach
- Regulatory compliance with mathematical certainty

### 🚨 **Tamper Detection**
- Any modification to even 1 reading out of 240 is immediately detected
- Cryptographic integrity protecting patient safety
- Complete audit trail without data exposure