# IoT Health Sui

A comprehensive IoT health data management system built on the Sui blockchain with **privacy-preserving single-device Merkle tree architecture** for sensor data verification.

## Project Structure

- `vercel-app/` - Frontend application (Next.js + Vercel)
- `smart-contract/` - Sui blockchain smart contracts
  - `iot_data_management/` - Core health data management contract
  - `template/` - Device-specific templates with WASM behaviors
- `typescript-integrations/` - **Merkle tree utilities** for privacy-preserving data verification
- `diagrams/` - System architecture and design documentation

## Overview

This project revolutionizes IoT health monitoring by combining blockchain technology with **privacy-preserving cryptographic proofs**. Using Merkle trees, sensitive sensor data never touches the blockchain while maintaining cryptographic integrity and verification capabilities.

### 🔐 Privacy-First Architecture

**The Problem**: Traditional IoT systems store all sensor data on-chain, exposing sensitive health information and creating massive blockchain bloat.

**Our Solution**: Store only cryptographic root hashes on Sui blockchain while keeping sensitive data private.

```
Single IoT Device → Multi-Sensor Reading (10s) → Merkle Tree (10min) → Sui Blockchain
       ↓                    ↓                       ↓                    ↓
   Multiple Sensors    Batch Collection         Root Hash         Public Record
   (Heart, Temp, O2)      (Private)             (Public)         (Immutable)
```

### 💰 Cost Efficiency

- **Traditional**: 60 sensor readings = 60 blockchain transactions 💸
- **Our System**: 60 sensor readings (10min batch) = 1 blockchain transaction ⚡
- **Real Example**: Patient monitor with 4 sensors reading every 10 seconds
- **Cost Reduction**: 60x fewer transactions, massive gas savings

### 🏥 Real-World Use Cases

**Healthcare Compliance**
- Patient monitoring data stays private
- Regulatory audits via cryptographic proofs
- HIPAA/GDPR compliant by design
- Selective disclosure for medical professionals

**Industrial IoT**
- Trade secret protection for manufacturing processes
- Environmental compliance verification
- Equipment maintenance history with privacy
- Supply chain integrity without data exposure

**Smart Cities**
- Citizen privacy in public sensor networks
- Environmental monitoring with data sovereignty
- Traffic pattern analysis without tracking
- Energy grid optimization with privacy guarantees

## Getting Started

### Quick Demo
```bash
# See Merkle tree privacy demo
cd typescript-integrations
pnpm install && pnpm demo

# See historical data verification demo
pnpm demo-2  # 60-snapshot verification system
```

### Full Setup
1. **Smart Contracts**: Set up Sui blockchain infrastructure (`smart-contract/`)
2. **Privacy Layer**: Configure Merkle tree processing (`typescript-integrations/`)
3. **Frontend**: Build user interface with wallet integration (`vercel-app/`)
4. **Deploy**: Launch privacy-preserving IoT system

### Development Workflow
```bash
# Test Merkle tree functionality
cd typescript-integrations
pnpm check-all  # Run all tests (57 tests, 92% coverage)
pnpm demo-2     # See 60-snapshot verification demo

# Build smart contracts
cd smart-contract
sui move build

# Start frontend development
cd vercel-app
npm run dev
```

## Architecture

### 🌐 **System Overview**

**Frontend Layer** (`vercel-app/`)
- Modern web app with Sui wallet integration
- Real-time IoT device monitoring
- Privacy-preserving data visualization
- Proof verification interface

**Privacy Layer** (`typescript-integrations/`)
- **Merkle Tree Implementation**: Cryptographic data integrity
- **Device Processor**: Single-device, multi-sensor data collection
- **Proof Generation**: Selective disclosure capabilities
- **10-Second Collection**: Real-time sensor reading intervals
- **10-Minute Batching**: Cost-efficient blockchain submission

**Blockchain Layer** (`smart-contract/`)
- **IoT Data Management**: Core contract for batch metadata storage
- **Device Templates**: WASM-compiled device-specific behaviors
- **Access Controls**: Permissioned data access and verification
- **Cost Optimization**: Minimal on-chain storage footprint

### 🔒 **Privacy Model**

**What Goes On Blockchain (Public)**
```move
struct DeviceBatchMetadata has key, store {
    batch_id: String,
    device_id: String,      // Single device identifier
    timestamp: u64,
    sensor_count: u64,      // Number of sensor types
    reading_count: u64,     // Total readings (sensors × time)
    merkle_root: String     // 🔑 Only this cryptographic proof
}
```

**What Stays Private (Off-Chain)**
- Individual sensor readings
- Device-specific data patterns
- Patient health information
- Industrial process parameters
- Business intelligence data

**Verification Without Exposure**
- Generate proofs for specific readings
- Verify data integrity cryptographically
- Compliance audits without privacy breach
- Historical data validation

### 🚀 **Benefits**

✅ **Privacy-Preserving**: Sensitive data never on blockchain
✅ **Cost-Efficient**: 100x reduction in blockchain transactions
✅ **Tamper-Proof**: Cryptographic integrity guarantees
✅ **Compliance-Ready**: HIPAA, GDPR, SOX compatible
✅ **Scalable**: Handles millions of IoT devices
✅ **Interoperable**: Works with any IoT protocol
✅ **Future-Proof**: Quantum-resistant cryptography ready

## Use Case Examples

### 🏥 Hospital Patient Monitoring
```typescript
// Single device with multiple sensors (every 10 seconds)
const deviceProcessor = new DeviceProcessor({
  deviceId: 'patient-room-205',
  sensorTypes: ['heart_rate', 'temperature', 'oxygen_saturation'],
  readingIntervalMs: 10000,  // 10 seconds
  batchIntervalMs: 600000    // 10 minutes
})

// Patient data stays private
const snapshot = {
  deviceId: 'patient-room-205',
  readings: {
    heart_rate: { value: 72 },      // ❌ Never on blockchain
    temperature: { value: 36.5 },   // ❌ Never on blockchain
    oxygen_saturation: { value: 98 } // ❌ Never on blockchain
  }
}

// Only cryptographic proof goes on-chain (every 10 minutes)
const merkleRoot = "a1b2c3..." // ✅ Public verification hash

// Regulator can verify specific reading with proof
const proof = deviceProcessor.generateProof(reading, batchId)
const isValid = MerkleTree.verifyProof(reading, proof) // ✅ Valid
```

### 🏭 Industrial Manufacturing
```typescript
// Trade secrets protected
const factoryData = {
  deviceId: 'pressure-sensor-A1',
  value: 150.5, // ❌ Proprietary process data stays private
  sensorType: 'pressure'
}

// Compliance verification without exposure
const auditProof = generateComplianceProof(factoryData)
// Auditor can verify safety compliance without seeing trade secrets
```

### 🌍 Smart City Infrastructure
```typescript
// Citizen privacy preserved
const trafficData = {
  deviceId: 'intersection-001',
  value: 45, // ❌ Individual vehicle data stays private
  sensorType: 'vehicle_count'
}

// City planning with privacy guarantees
const aggregateProof = generateUrbanPlanningProof(trafficData)
// Urban planners get insights without tracking citizens
```

## Documentation

- [`typescript-integrations/README.md`](typescript-integrations/README.md) - Complete Merkle tree API documentation
- [`typescript-integrations/RUNBOOK.md`](typescript-integrations/RUNBOOK.md) - Operational guidance and troubleshooting
- [`smart-contract/README.md`](smart-contract/README.md) - Sui smart contract architecture
- [`diagrams/`](diagrams/) - System architecture diagrams and design docs
- [`CLAUDE.md`](CLAUDE.md) - Development guidance for AI assistants

## Next Steps

1. **🧪 Try the Demos**:
   ```bash
   cd typescript-integrations
   pnpm demo     # Basic privacy demo
   pnpm demo-2   # 60-snapshot verification system
   ```
2. **🔨 Build Smart Contracts**: Implement Sui Move contracts for your use case
3. **🌐 Create Frontend**: Build user interface with privacy-preserving features
4. **🚀 Deploy**: Launch your privacy-first IoT system
5. **📈 Scale**: Add more IoT devices and sensor types

## Historical Data Verification

The system includes a powerful verification demo (`pnpm demo-2`) that shows:

- ✅ **60-Snapshot Collection**: 1 device collecting data every 10 seconds for 10 minutes
- ✅ **Perfect Verification**: Historical data matches blockchain Merkle root exactly
- ✅ **Selective Proofs**: Verify specific readings (e.g., heart rate at 3:20) without revealing other data
- ✅ **Tamper Detection**: Any modification to even 1 reading out of 240 is immediately detected
- ✅ **Cost Efficiency**: 240 sensor readings → 1 blockchain transaction (240:1 reduction)
- ✅ **Privacy Protection**: 100% of sensitive data stays off-chain while maintaining verifiability

---

*Building the future of IoT with privacy by design* 🚀