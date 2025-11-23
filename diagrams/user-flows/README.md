# User Flows - IoT Health Sui

This directory contains comprehensive user journey and workflow diagrams for the IoT Health Sui application, documenting the complete data lifecycle from device data submission to consumer verification.

## Overview

The IoT Health Sui system enables privacy-preserving IoT health data sharing through three main actor roles:
1. **IoT Devices**: Multi-sensor devices that collect and submit encrypted health data
2. **IoT Providers**: Device owners who register devices and manage access control
3. **Data Consumers**: Authorized users who decrypt and verify device data

## Architecture Summary

**Privacy-Preserving Design**:
- **SEAL Encryption**: Threshold encryption (2-of-3 key servers) for decentralized access control
- **Merkle Trees**: Cryptographic proofs for data integrity verification
- **Sui Blockchain**: Immutable storage of Merkle roots and access policies
- **Programmable Access Control**: On-chain whitelist verification for decryption

**Data Flow**:
```
IoT Device → Collect Readings → Build Merkle Tree → SEAL Encrypt
           → Submit to Blockchain → Store Encrypted Batch

Data Consumer → Request Decrypt → Wallet Signature → SEAL Approve (Check Whitelist)
              → SEAL Decrypt → Verify Merkle Root → Visualize Data
```

## User Flows by Actor

### Device Flows

Automated processes executed by IoT devices.

#### [Submit Batch Data](./device/submit-batch-data.md)
**Purpose**: Submit encrypted sensor data batches to blockchain

**Key Steps**:
1. Collect 6 sensor snapshots (10-second intervals)
2. Build Merkle tree from readings
3. Encrypt batch with SEAL
4. Calculate cumulative Merkle root (chain with previous)
5. Submit transaction to Sui blockchain

**Technology**:
- Merkle tree construction for data integrity
- SEAL encryption with key ID: `registry + device + timestamp`
- Cumulative root chaining: `Hash(prev_root + batch_root)`
- Single blockchain transaction per batch

**Timing**: ~65 seconds per batch (60s collection + 5s processing/submission)

---

### IoT Provider Flows

Web UI interactions for device owners and data providers.

#### [Add Device](./iot-provider/add-device.md)
**Purpose**: Register new IoT device on blockchain

**Key Steps**:
1. Connect Sui wallet
2. Enter device information (name, address, sensors)
3. Sign transaction with wallet
4. DeviceHistory object created on-chain
5. Owner added to whitelist automatically

**Move Call**: `registry::add_device`

**Objects Created**:
- DeviceHistory object (stores Merkle root, batch index)
- Whitelist object (contains allowed users for decryption)

**Initial State**:
- `merkle_root`: empty
- `batch_index`: 0
- `allowed_users`: [owner_address]

#### [Manage Device Access](./iot-provider/manage-access.md)
**Purpose**: Grant or revoke data access for consumers

**Grant Access**:
1. Enter user Sui address
2. Sign `grant_device_access` transaction
3. User added to whitelist on-chain
4. User can decrypt ALL batches (past and future)

**Revoke Access**:
1. Select user from allowed list
2. Confirm revocation
3. Sign `revoke_device_access` transaction
4. User removed from whitelist
5. User can no longer decrypt any batches

**Move Calls**:
- `registry::grant_device_access`
- `registry::revoke_device_access`

**SEAL Integration**:
- Whitelist checked during `seal_approve` transaction
- Real-time access control (changes immediate)
- All-or-nothing access (cannot grant batch-level permissions)

---

### Data Consumer Flows

Web UI interactions for authorized data consumers.

#### [Decrypt Batch Data](./data-consumer/decrypt-batch-data.md)
**Purpose**: Decrypt encrypted sensor data using SEAL

**Key Steps**:
1. Connect Sui wallet
2. Click "Decrypt Data" button
3. Sign personal message for SessionKey (critical UX moment)
4. For each batch:
   - Build `seal_approve` transaction
   - SEAL verifies user in whitelist
   - Key servers decrypt shares (2-of-3 threshold)
   - Combine shares to decrypt batch
5. Unlock sensor tabs with real data
6. Display time-series charts

**SEAL Architecture**:
- **SessionKey**: 10-minute TTL, single signature authorizes multiple decryptions
- **Threshold Encryption**: 2-of-3 key servers required
- **seal_approve**: On-chain whitelist verification before decryption
- **Programmable Access Control**: Move smart contract enforces permissions

**Technology**:
- `@mysten/seal` SDK for SEAL client
- `useSignPersonalMessage` hook for wallet signature
- Transaction bytes built for policy verification
- JSON parsing of decrypted batch payloads

**Performance**:
- ~2-3 seconds per batch
- Parallel decryption (up to 3 concurrent)
- Progress indicator for user feedback

#### [Verify Merkle History](./data-consumer/verify-merkle-history.md)
**Purpose**: Verify data integrity against blockchain Merkle root

**Key Steps**:
1. Fetch on-chain Merkle root from DeviceHistory
2. For each decrypted batch (chronologically):
   - Convert to SensorReading format (ONE per snapshot)
   - Build Merkle tree
   - Chain roots: first batch direct, subsequent `Hash(prev + current)`
3. Compare computed root with on-chain root
4. Display green checkmark if match, red X if mismatch

**Critical Implementation Detail**:
```typescript
// CORRECT: Create ONE SensorReading per snapshot
readings.push({
  deviceId: batch.device_address,
  timestamp: reading.timestamp,
  sensorType: "multi_sensor_snapshot",  // Fixed type
  value: reading.temp,                   // First sensor value
  unit: "snapshot",
  sequence: reading.reading_index,
});
// Result: 6 SensorReadings for 6 snapshots
```

**Common Mistake**:
Creating one SensorReading per sensor type (24 readings for 6 snapshots × 4 sensors) → verification fails

**Verification Guarantees**:
- ✅ Data integrity (no tampering)
- ✅ Completeness (no missing batches)
- ✅ Authenticity (matches device submission)
- ✅ Chronological order (correct sequence)
- ✅ Immutability (tamper-evident audit trail)

**Performance**:
- ~10ms per batch
- Much faster than decryption
- Immediate user feedback

---

## Key Concepts

### Batch Structure
6 sensor readings per batch (10-second intervals):
```json
{
  "device_address": "0x...",
  "reading_count": 6,
  "readings": [
    {
      "timestamp": 1732406421000,
      "reading_index": 0,
      "temp": 36.5,
      "oxyg": 98.0,
      "co2": 400.0,
      "heart_rate": 72.0
    }
    // ... 5 more readings
  ]
}
```

### SEAL Key ID Format
```
Registry ID (64 hex chars) + Device Address (64 hex chars) + Timestamp (16 hex chars)
Example: abc123...def456...00000001732406421
```

### Cumulative Merkle Root
```
Batch 0: root0 = MerkleTree(batch0).getRootHash()
Batch 1: root1 = Hash(root0 + MerkleTree(batch1).getRootHash())
Batch 2: root2 = Hash(root1 + MerkleTree(batch2).getRootHash())
...
Final root stored in DeviceHistory on-chain
```

### Whitelist-Based Access Control
```
DeviceHistory Object
  └─ Dynamic Field: "whitelist"
       └─ Whitelist Object
            └─ allowed_users: VecSet<address>

seal_approve checks: Is tx.sender in allowed_users?
  → Yes: Key servers decrypt shares
  → No: Access denied
```

## Critical UX Moments

### 1. Wallet Signature for Device Registration
**Flow**: Add Device → Sign Transaction
**User sees**: "Add Device" transaction with gas fee
**Impact**: Creates DeviceHistory object, initializes whitelist

### 2. Wallet Signature for SessionKey (Decryption)
**Flow**: Decrypt Data → Sign Personal Message
**User sees**: "Sign Personal Message" popup
**Impact**: Authorizes decryption for 10 minutes (multiple batches)

### 3. Green Checkmark after Verification
**Flow**: Verify History → ✅ Verified
**User sees**: Green checkmark button + verification results card
**Impact**: Confirms data integrity, enables data export

## Technology Stack

**Blockchain**:
- Sui blockchain (Move language)
- `@mysten/sui` SDK for blockchain interactions
- `@mysten/dapp-kit` for wallet integration

**Encryption**:
- SEAL (Sui Encryption And Listing)
- `@mysten/seal` SDK for SEAL client
- Boneh-Franklin IBE with BLS12-381 curve
- Threshold encryption (2-of-3 key servers)

**Privacy**:
- Merkle trees for data integrity
- SHA-256 hashing with leaf/internal prefixes
- Cumulative root chaining for sequential integrity

**Frontend**:
- Next.js 15 + React 19
- Recharts for time-series visualization
- TailwindCSS + shadcn/ui components

## Diagram Format

All diagrams use **Mermaid flowcharts** with consistent color coding:

- **Purple (#8470FF)**: On-chain actions (blockchain transactions, Move calls)
- **Red (#FF6B6B)**: SEAL actions (encryption, decryption, key management)
- **Teal (#4ECDC4)**: UI actions (user input, button clicks, navigation)
- **Yellow (#FFD93D)**: Merkle actions (tree building, root chaining, verification)
- **Green (#2ECC71)**: Success states (verification passed, data unlocked)
- **Red (#E74C3C)**: Error states (access denied, verification failed, transaction errors)

## Common Error Scenarios

### Access Denied
**Cause**: User not in device whitelist
**Flow**: Decrypt → SEAL Approve → Access Denied
**Solution**: Device owner grants access via Manage Access flow

### Verification Failed
**Cause**: Wrong SensorReading format (multiple per snapshot)
**Flow**: Verify → Root Mismatch
**Solution**: Use ONE SensorReading per snapshot with "multi_sensor_snapshot" type

### Signature Rejected
**Cause**: User cancels wallet signature
**Flow**: Decrypt → Sign Personal Message → Cancelled
**Solution**: User retries decryption, approves signature

### SEAL Service Unavailable
**Cause**: Key servers timeout or insufficient servers (need 2-of-3)
**Flow**: Decrypt → SEAL API Error
**Solution**: Retry with exponential backoff

## File Structure

```
user-flows/
├── README.md                          # This file
├── device/
│   ├── README.md                      # Device operations overview
│   └── submit-batch-data.md           # Batch submission flow
├── iot-provider/
│   ├── add-device.md                  # Device registration flow
│   └── manage-access.md               # Grant/revoke access flow
└── data-consumer/
    ├── decrypt-batch-data.md          # SEAL decryption flow
    └── verify-merkle-history.md       # Merkle verification flow
```

## Related Documentation

- **[C4 Architecture Diagrams](../c4/)** - System architecture at multiple levels
- **[Smart Contract Tests](../../typescript-integrations/src/__tests__/smart-contract.test.ts)** - Implementation details
- **[Vercel App](../../vercel-app/)** - Frontend implementation
- **[TypeScript Integrations](../../typescript-integrations/)** - Merkle tree and SEAL utilities

## Usage Notes

- All flows documented from actual implementation (not theoretical)
- Move function calls match deployed smart contract
- UI components reference actual file paths in vercel-app
- SEAL key ID format matches device-data-submitter.ts
- Merkle verification logic matches verify-device-history.ts

## Master's Thesis Context

These user flows document the complete privacy-preserving IoT data marketplace implementation for a master's thesis on blockchain-based IoT data management with cryptographic privacy guarantees.

**Key Contributions**:
1. SEAL threshold encryption for decentralized access control
2. Cumulative Merkle root chaining for tamper-evident data integrity
3. On-chain programmable access policies (whitelist-based)
4. Single-device, multi-sensor architecture with 6-reading batches
5. Web3 wallet integration for user authentication and authorization
