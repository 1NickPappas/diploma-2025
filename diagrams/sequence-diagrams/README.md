# Sequence Diagrams - IoT Health Sui

This directory contains technical sequence diagrams showing system interactions, message exchanges, and temporal relationships between components in the IoT Health Sui application.

## Overview

Sequence diagrams document the **technical implementation details** of key system flows, complementing the [user flow diagrams](../user-flows/) by showing:
- Message exchanges between components
- Timing and performance characteristics
- Blockchain transaction flows
- SEAL threshold encryption protocol
- Merkle tree verification process
- Wallet signature interactions

## Diagram Structure

### Format
All diagrams use **Mermaid sequenceDiagram** syntax for consistency and renderability in markdown.

### Participants
- **Actors** (`actor`): Human users (stick figure icons)
  - IoT Provider, Data Consumer
- **Boxes** (`box`): Grouped components
  - Device (Sensor Hardware, Device Processor, Reading Buffer)
  - Web Application (Web UI, Wallet, Merkle Tree Utility)
- **External Services**: SEAL, Sui Blockchain

### Design Principles
1. **Simplified Participants**: Consolidated components for readability
   - Sui Blockchain handles Registry Module and DeviceHistory operations
   - SEAL handles both client and key servers (2-of-3 threshold)
2. **Clear Timing**: Performance annotations for each phase
3. **Error Paths**: Alternative flows for common error scenarios
4. **No HTML Entities**: Plain text only (Mermaid compatibility)

## Sequence Diagrams by Category

### Device Flows

#### [Submit Batch Data](./device/submit-batch-data.md)
**Purpose**: Complete IoT device data submission flow from sensor reading to blockchain storage

**Key Phases**:
1. **Data Collection** (60s): Collect 6 sensor snapshots at 10-second intervals
2. **Merkle Tree** (<100ms): Build Merkle tree from 6 readings
3. **SEAL Encryption** (~1s): Encrypt batch with threshold encryption
4. **Cumulative Root** (<100ms): Chain with previous root using SHA-256
5. **Blockchain Submission** (3-5s): Submit transaction and update DeviceHistory

**Participants**: Sensor Hardware, Device Processor, Reading Buffer, Merkle Tree Utility, SEAL, Sui Blockchain

**Total Time**: ~65 seconds per batch

**Key Concepts**:
- 6-reading batch system (10-second intervals)
- ONE SensorReading per snapshot (sensorType: "multi_sensor_snapshot")
- Cumulative root chaining: `Hash(prev_root + batch_root)`
- SEAL key ID format: `registry_id + device_address + timestamp`

---

### IoT Provider Flows

#### [Register Device](./iot-provider/register-device.md)
**Purpose**: Device registration flow with wallet signature and on-chain object creation

**Key Phases**:
1. **Wallet Connection** (~1-2s): Connect Sui wallet extension
2. **Device Entry** (variable): Enter device name, address, sensors
3. **Transaction Build** (<100ms): Build `registry::add_device` Move call
4. **Wallet Signature** (~1-2s + user): Sign transaction with private key
5. **Blockchain Execution** (3-5s): Create DeviceHistory and Whitelist objects

**Participants**: IoT Provider (actor), Web UI, Sui Wallet, Sui Blockchain

**Total Time**: ~7 seconds + user approval time

**On-Chain Objects Created**:
- **DeviceHistory**: Stores merkle_root, batch_index, last_update_timestamp
- **Whitelist**: Contains allowed_users (owner auto-added)

**Key Concepts**:
- Web3 wallet integration with dApp Kit
- Owner automatically added to whitelist
- Initial state: merkle_root empty, batch_index 0

#### [Manage Access](./iot-provider/manage-access.md)
**Purpose**: Grant and revoke data access with whitelist updates

**Grant Access Flow**:
1. View current allowed users
2. Enter consumer address
3. Build `registry::grant_device_access` transaction
4. Sign with wallet
5. Add user to whitelist on-chain
6. User can immediately decrypt all batches

**Revoke Access Flow**:
1. Select user from allowed list
2. Confirm revocation
3. Build `registry::revoke_device_access` transaction
4. Sign with wallet
5. Remove user from whitelist on-chain
6. User immediately loses decrypt ability

**Participants**: Device Owner (actor), Web UI, Sui Wallet, Sui Blockchain

**Total Time**: ~7 seconds per operation + user approval

**SEAL Integration**:
- Whitelist checked during `seal_approve` before decryption
- Real-time access control (changes immediate)
- All-or-nothing access (cannot grant batch-level permissions)

---

### Data Consumer Flows

#### [Decrypt Batch Data](./data-consumer/decrypt-batch-data.md)
**Purpose**: SEAL threshold decryption with SessionKey and whitelist verification

**Key Phases**:
1. **Initialization** (~500ms): Fetch DeviceHistory and batch metadata
2. **SessionKey Creation** (~1-2s + user): Create SessionKey, sign personal message
3. **Batch Decryption Loop** (~2-3s per batch): For each batch (parallel: up to 3 concurrent)
   - Fetch encrypted batch from blockchain
   - Create SEAL key ID
   - Build `seal_approve` transaction
   - SEAL verifies user in whitelist
   - 2-of-3 key servers decrypt shares
   - Combine shares, reconstruct key, decrypt batch
4. **UI Update** (<100ms): Unlock sensor tabs, display charts

**Participants**: Data Consumer (actor), Web UI, Sui Wallet, SEAL, Sui Blockchain

**Total Time**: ~27 seconds for 10 batches

**Critical UX Moment**: Wallet signature for SessionKey
- Single signature authorizes multiple decryptions
- 10-minute TTL
- Reduces signature fatigue

**SEAL Architecture**:
- **Threshold**: 2-of-3 key servers required
- **Policy Check**: `seal_approve` verifies whitelist before decryption
- **Boneh-Franklin IBE**: Identity-based encryption with BLS12-381 curve
- **Fault Tolerance**: System works with 1 server offline

#### [Verify Merkle History](./data-consumer/verify-merkle-history.md)
**Purpose**: Cryptographic verification using cumulative Merkle root chaining

**Key Phases**:
1. **Fetch On-Chain Root** (~200ms): Get DeviceHistory.merkle_root from blockchain
2. **Initialize Verification** (<1ms): Sort batches chronologically
3. **Batch Processing Loop** (~10ms per batch): For each batch
   - Convert to SensorReadings (ONE per snapshot)
   - Build Merkle tree
   - Chain roots: first batch direct, subsequent `Hash(prev + current)`
4. **Final Comparison** (<1ms): Compare computed vs on-chain root

**Participants**: Data Consumer (actor), Web UI, Merkle Tree Utility, Sui Blockchain

**Total Time**: ~300ms for 10 batches

**Verification Guarantees** (if successful):
- ✅ Data integrity (no tampering)
- ✅ Completeness (no missing batches)
- ✅ Authenticity (matches device submission)
- ✅ Chronological order (correct sequence)
- ✅ Immutability (tamper-evident audit trail)

**Common Failure**: Wrong SensorReading format (creating multiple per snapshot instead of ONE)

---

## Technical Details Captured

### Move Smart Contract Calls

**Device Registration**:
```move
public entry fun add_device(
    registry: &mut Registry,
    device_address: address,
    device_name: String,
    sensors: vector<String>,
    ctx: &mut TxContext
)
```

**Batch Submission**:
```move
public entry fun submit_device_data(
    registry: &mut Registry,
    device_history: &mut DeviceHistory,
    timestamp: u64,
    encrypted_data: vector<u8>,
    cumulative_root: vector<u8>,
    ctx: &mut TxContext
)
```

**Access Management**:
```move
public entry fun grant_device_access(
    registry: &mut Registry,
    device_address: address,
    user_address: address,
    ctx: &mut TxContext
)

public entry fun revoke_device_access(
    registry: &mut Registry,
    device_address: address,
    user_address: address,
    ctx: &mut TxContext
)
```

**SEAL Policy Check**:
```move
public fun seal_approve(
    key_id: vector<u8>,
    device_address: address,
    registry: &Registry,
    ctx: &TxContext
): bool
```

### SEAL Protocol Details

**Encryption**:
- Identity-Based Encryption (IBE)
- BLS12-381 elliptic curve
- Key ID: `registry_id + device_address + timestamp` (hex)
- Threshold: 2-of-3 key servers

**Decryption**:
- SessionKey with 10-minute TTL
- Wallet signature for authorization
- `seal_approve` transaction for policy verification
- Lagrange interpolation for key reconstruction

### Merkle Tree Operations

**Hash Function**:
```typescript
// Leaf nodes
Hash(0x00 || data)

// Internal nodes
Hash(0x01 || left_hash || right_hash)
```

**Cumulative Root Chaining**:
```typescript
Batch 0: cumulative_0 = H(batch_0)
Batch n: cumulative_n = H(cumulative_{n-1} || H(batch_n))
```

### Timing Performance

| Operation | Duration | Notes |
|-----------|----------|-------|
| Sensor reading | 10s interval | 6 readings per batch |
| Merkle tree build | <100ms | 6 readings → root hash |
| SEAL encryption | ~1s | Threshold key distribution |
| Blockchain TX | 3-5s | Transaction confirmation |
| Batch submission total | ~65s | Complete cycle |
| SEAL decryption | ~2-3s | Per batch with policy check |
| 10 batches decrypt | ~25s | Parallel (3 concurrent) |
| Merkle verification | ~300ms | 10 batches local computation |

## Critical UX Moments

### 1. Wallet Signature for Device Registration
**Flow**: Register Device → Sign Transaction
**User sees**: Transaction details with gas fee
**Impact**: Creates DeviceHistory, initializes whitelist

### 2. Wallet Signature for SessionKey (Decryption)
**Flow**: Decrypt Data → Sign Personal Message
**User sees**: "Sign Personal Message" popup (10 min TTL)
**Impact**: Authorizes decryption for multiple batches

### 3. Green Checkmark after Verification
**Flow**: Verify History → ✅ Verified
**User sees**: Green checkmark button + verification results card
**Impact**: Confirms data integrity, enables export

## Error Scenarios Documented

### Access Denied (Decryption)
- **Cause**: User not in whitelist
- **Detection**: `seal_approve` returns false
- **UI**: Access denied alert
- **Recovery**: Device owner grants access

### Verification Failed
- **Cause**: Wrong SensorReading format
- **Detection**: Computed root ≠ on-chain root
- **UI**: Red X with mismatched roots
- **Recovery**: Fix conversion (ONE per snapshot)

### Transaction Rejected
- **Cause**: User cancels wallet signature
- **Detection**: Wallet returns error
- **UI**: Cancellation message
- **Recovery**: User retries operation

## Relationship to Other Documentation

### Compared to User Flows
- **User Flows**: High-level decision paths, business logic, user journeys
- **Sequence Diagrams**: Technical implementation, message exchanges, timing details

### Compared to C4 Diagrams
- **C4 Diagrams**: Static architecture (system context, containers, components)
- **Sequence Diagrams**: Dynamic behavior (runtime interactions, message flows)

### Integration
All three documentation types work together:
1. **C4 Diagrams** show static architecture
2. **User Flows** show user decision paths
3. **Sequence Diagrams** show technical implementation details

## File Structure

```
sequence-diagrams/
├── README.md                           # This file
├── device/
│   └── submit-batch-data.md            # Device batch submission
├── iot-provider/
│   ├── register-device.md              # Device registration
│   └── manage-access.md                # Grant/revoke access
└── data-consumer/
    ├── decrypt-batch-data.md           # SEAL decryption
    └── verify-merkle-history.md        # Merkle verification
```

## Usage for Master's Thesis

These sequence diagrams serve as technical documentation for the thesis, demonstrating:

1. **Privacy-Preserving Architecture**: SEAL threshold encryption with 2-of-3 key servers
2. **Data Integrity**: Cumulative Merkle root chaining for tamper-evident audit trail
3. **Decentralized Access Control**: On-chain programmable policies via Move smart contracts
4. **Web3 Integration**: Sui wallet signatures for authentication and authorization
5. **Real-Time IoT**: 6-reading batches with 60-second collection cycles
6. **Performance Characteristics**: Actual timing data for each operation

Each diagram includes:
- Actual Move function calls (not theoretical)
- Real performance timings (measured in implementation)
- Error handling and edge cases
- Security considerations and guarantees
- Links to implementation code

## Related Documentation

- **[User Flows](../user-flows/)** - User journey and workflow diagrams
- **[C4 Architecture](../c4/)** - System architecture at multiple levels
- **[Smart Contract Tests](../../typescript-integrations/src/__tests__/smart-contract.test.ts)** - Test cases showing actual usage
- **[Vercel App](../../vercel-app/)** - Frontend implementation
- **[TypeScript Integrations](../../typescript-integrations/)** - Merkle tree and SEAL utilities
