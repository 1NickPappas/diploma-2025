# C4 Architecture Diagrams - IoT Health Sui

This directory contains C4 model architecture diagrams showing the static structure of the IoT Health Sui system at multiple levels of abstraction, from system context down to component details.

## Overview

C4 diagrams document the **static architecture** of the system, complementing the [sequence diagrams](../sequence-diagrams/) (dynamic behavior) and [user flows](../user-flows/) (user journeys) by showing:
- System context and external dependencies
- Container architecture and technology choices
- Component organization within containers
- Actual implementation structure (not theoretical design)

## Key Architectural Characteristics

### Serverless Web3 dApp Architecture
- **No Backend API**: Frontend directly interacts with Sui blockchain via @mysten/sui SDK
- **No Database**: All persistent data stored on Sui blockchain as Move objects
- **Client-Side Operations**: Merkle tree computation and SEAL encryption happen locally
- **Web3 Wallet Integration**: Sui dApp Kit for transaction signing and authentication

### Privacy-Preserving Design
- **SEAL Threshold Encryption**: 2-of-3 key servers for decentralized key management
- **Client-Side Encryption**: Devices encrypt locally using IBE public parameters
- **Server-Side Decryption**: Web app requests decryption from SEAL servers with SessionKey
- **On-Chain Access Control**: Whitelist stored on blockchain, enforced via seal_approve

### Data Integrity System
- **Cumulative Merkle Roots**: Sequential chaining prevents tampering
- **Local Verification**: Web app computes roots and compares with on-chain values
- **6-Reading Batches**: 60-second cycles (10-second intervals) for IoT data collection

## C4 Model Levels

### Level 1: System Context
Shows the big picture - how the IoT Health Sui system fits into its environment

### Level 2: Container
Shows the high-level technology choices - web application, blockchain, key servers

### Level 3: Component
Shows how containers are structured internally - React components, SDKs, Move modules

### Level 4: Code
(Not included - implementation details in codebase)

## Diagrams by Level

### System Context Diagram

#### [System Context](./system-context/system.md)
**Purpose**: High-level view of IoT Health Sui ecosystem and external systems

**Systems**:
- **IoT Sui Platform**: Frontend Web3 dApp with direct blockchain integration
- **IoT Device**: Multi-sensor device collecting data every 10s, submitting batches every 60s
- **Sui Blockchain Network**: Stores encrypted batches, Merkle roots, access policies
- **SEAL Key Servers**: Distributed 2-of-3 threshold key management

**Key Users**:
- **IoT Provider**: Registers devices, grants/revokes access
- **Data Consumer**: Views devices, decrypts data, verifies integrity

**Key Relationships**:
- Devices → Sui Blockchain (direct submission, not via platform)
- Platform → Sui Blockchain (reads data, submits transactions via SDK)
- Platform → SEAL (requests decryption with SessionKey)
- SEAL → Sui Blockchain (validates access via seal_approve policy)

---

### Container Diagrams

#### [Platform Container](./container/platform.md)
**Purpose**: Technology stack and container organization for IoT Sui Platform

**Platform Boundary** (single container):
- **Web Application**: Next.js, React, Vercel
  - Serverless Web3 dApp
  - Direct blockchain integration via @mysten/sui SDK
  - SEAL integration via @mysten/seal SDK
  - Wallet connection via Sui dApp Kit

**Removed from Initial Design**:
- ❌ API Application (doesn't exist in implementation)
- ❌ Database (all data on blockchain)

**Key Architecture Decision**: Frontend-only with direct SDK integration to reduce complexity and embrace Web3 patterns

#### [IoT Network Container](./container/iot-network.md)
**Purpose**: Internal structure of IoT device with sensors and processing

**Device Components**:
- **Multi-Sensor Hardware**: Temperature, oxygen, CO2, heart rate sensors
- **Device Processor**: Collects snapshots every 10s, builds Merkle trees, encrypts batches locally
- **Reading Buffer**: Stores 6 snapshots (60 seconds) before batch processing

**Data Flow**:
1. Sensors → Processor: Multi-sensor snapshot every 10 seconds
2. Processor → Buffer: Store snapshot (fills with 6 readings)
3. Processor → Sui Blockchain: Submit encrypted batch + cumulative Merkle root every 60 seconds

**Key Details**:
- 6-reading batches (not continuous streaming)
- Local SEAL encryption using IBE public parameters
- Direct blockchain submission via JSON-RPC

#### [Sui Network Container](./container/sui-network.md)
**Purpose**: Sui blockchain architecture with Fullnode and Validator

**Sui Components**:
- **Sui Fullnode**: Processes transactions, maintains state, executes Move smart contracts
- **Sui Validator**: Validates transactions, participates in Mysticeti consensus

**External Interactions**:
- IoT Device → Fullnode: Submit encrypted batches with cumulative Merkle roots
- Platform → Fullnode: Read device data, submit transactions via SDK

**Consensus**: Mysticeti (Sui's high-throughput consensus protocol)

---

### Component Diagrams

#### [Web Application Components](./component/web-app.md)
**Purpose**: Internal component structure of Next.js web application

**React Components (Next.js Pages)**:
- **Device Management**: Register devices, view device list with metadata
- **Access Management**: Grant/revoke whitelist access for data consumers
- **Batch Data Display**: Decrypt batches, display time-series charts per sensor
- **Merkle Verification**: Verify cumulative root with green checkmark UI

**SDK Integration Layer**:
- **Sui Client** (@mysten/sui): Read on-chain objects, build and submit transactions
- **dApp Kit** (@mysten/dapp-kit): Wallet connection, sign transactions, sign personal messages
- **SEAL Client** (@mysten/seal): SessionKey management, threshold decryption requests

**Local Utilities**:
- **Merkle Tree Utility**: Build Merkle trees, compute roots, chain cumulative roots
- **Crypto Utility**: SHA-256 hashing with 0x00/0x01 prefixes (second preimage protection)

**Component Flows**:
- Device Management → dApp Kit → Sui Fullnode (register device with wallet signature)
- Access Management → Sui Client → Sui Fullnode (fetch whitelist, grant/revoke access)
- Batch Display → SEAL Client → SEAL Servers (decrypt batches with SessionKey)
- Merkle Verification → Merkle Utility (compute cumulative root locally)
- Merkle Verification → Sui Client → Sui Fullnode (fetch on-chain root for comparison)

**Removed from Initial Design**:
- ❌ API Service (direct SDK usage instead)
- ❌ Backend API calls (all operations client-side or blockchain)

#### [Sui Smart Contracts Components](./component/sui-validation.md)
**Purpose**: Move smart contract modules and on-chain object structure

**Registry Module (Move Entry Functions)**:
- **add_device**: Create DeviceHistory and Whitelist objects
  - Initialize merkle_root as empty
  - Set batch_index to 0
  - Add owner to allowed_users
- **submit_device_data**: Store encrypted batch, update cumulative Merkle root
  - Update DeviceHistory.merkle_root
  - Increment DeviceHistory.batch_index
  - Add EncryptedBatch as dynamic field (keyed by timestamp)
- **grant_device_access**: Add user to Whitelist allowed_users
  - Verify caller is device owner
  - Insert user_address to VecSet
  - Emit AccessGranted event
- **revoke_device_access**: Remove user from Whitelist allowed_users
  - Verify caller is device owner
  - Remove user_address from VecSet
  - Emit AccessRevoked event
- **seal_approve**: Validate user in whitelist for SEAL decryption
  - Check if tx sender is in allowed_users
  - Return bool (true = approved, false = denied)
  - Called by SEAL servers before decryption

**On-Chain Objects**:
- **DeviceHistory** (Move Object):
  - Fields: merkle_root, batch_index, last_update_timestamp, owner
  - Stored as dynamic field of Registry (keyed by device_address)
- **Whitelist** (Dynamic Field):
  - Contains allowed_users VecSet<address>
  - Stored as dynamic field of DeviceHistory (key: b"whitelist")
- **EncryptedBatch** (Dynamic Field):
  - Encrypted batch data (vector<u8>)
  - Stored as dynamic field of DeviceHistory (keyed by timestamp)

**Access Control Flow**:
1. Owner calls grant_device_access → User added to Whitelist
2. User requests decryption → SEAL calls seal_approve
3. seal_approve checks Whitelist → Returns true/false
4. If true: SEAL decrypts batch; If false: Access denied

---

## Architecture Evolution

### Initial Design (Conceptual)
- Platform with backend API and database
- Traditional REST API architecture
- Device sends data to platform API
- Platform processes and stores in database
- Platform submits to blockchain

### Actual Implementation (Web3 Native)
- Serverless Web3 dApp (frontend only)
- Direct blockchain SDK integration
- Device submits directly to blockchain
- All data stored on blockchain
- No backend API, no database

**Why the change?**
1. **Simplified Architecture**: Fewer components to maintain
2. **Web3 Best Practices**: Embrace decentralized patterns
3. **Reduced Costs**: No backend infrastructure
4. **Enhanced Security**: No API to compromise
5. **Vercel Deployment**: Serverless frontend scales automatically

---

## Key Technical Details Captured

### Sui Blockchain Integration

**Read Operations** (via @mysten/sui SDK):
```typescript
// Fetch device list
const devices = await client.getOwnedObjects({
  owner: userAddress,
  filter: { StructType: `${PACKAGE_ID}::registry::DeviceHistory` }
});

// Fetch whitelist
const whitelist = await client.getDynamicFieldObject({
  parentId: deviceHistoryId,
  name: { type: "vector<u8>", value: "whitelist" }
});

// Fetch encrypted batch
const batch = await client.getDynamicFieldObject({
  parentId: deviceHistoryId,
  name: { type: "u64", value: timestamp.toString() }
});
```

**Write Operations** (via Transaction builder):
```typescript
const tx = new Transaction();
tx.moveCall({
  target: `${PACKAGE_ID}::registry::add_device`,
  arguments: [
    tx.object(REGISTRY_ID),
    tx.pure.address(deviceAddress),
    tx.pure.string(deviceName),
    tx.pure.vector("string", sensors)
  ]
});
await signAndExecuteTransaction({ transaction: tx });
```

### SEAL Integration

**Encryption (Device - Local)**:
```typescript
// Uses IBE public parameters (no server call)
const encrypted = await sealClient.encrypt({
  data: JSON.stringify(batchPayload),
  keyId: registryId + deviceAddress + timestamp,
  policyId: devicePolicyId
});
```

**Decryption (Web App - Server)**:
```typescript
// Requires SessionKey + seal_approve validation
const sessionKey = await SessionKey.create({
  address: userAddress,
  packageId: PACKAGE_ID,
  ttlMin: 10
});

const decrypted = await sealClient.decrypt({
  data: encryptedData,
  sessionKey,
  txBytes: sealApproveTxBytes
});
```

### Merkle Tree Verification

**Cumulative Root Computation**:
```typescript
let cumulativeRoot = '';
for (let i = 0; i < batches.length; i++) {
  const merkleTree = new MerkleTree(sensorReadings);
  const batchRoot = merkleTree.getRootHash();

  if (i === 0) {
    cumulativeRoot = batchRoot;
  } else {
    // Chain with previous: SHA-256(prevRoot + batchRoot)
    cumulativeRoot = chainMerkleRoots(cumulativeRoot, batchRoot);
  }
}

// Compare with on-chain root
const isValid = cumulativeRoot === onChainRoot;
```

**Hash Function with Prefixes**:
```typescript
// Leaf nodes: prevent second preimage attacks
hash('0x00' + data)

// Internal nodes
hash('0x01' + leftHash + rightHash)
```

---

## Technology Stack

### Frontend (Web Application)
- **Framework**: Next.js 14 (App Router)
- **UI Library**: React 18
- **Styling**: Tailwind CSS
- **Deployment**: Vercel (serverless)
- **Language**: TypeScript

### Blockchain Integration
- **SDK**: @mysten/sui (Sui TypeScript SDK)
- **Wallet**: @mysten/dapp-kit (Sui Wallet integration)
- **Smart Contracts**: Move 2024 Edition

### Privacy & Encryption
- **SEAL SDK**: @mysten/seal
- **Encryption**: Boneh-Franklin IBE with BLS12-381 curve
- **Key Management**: 2-of-3 threshold servers

### Data Integrity
- **Merkle Trees**: Custom TypeScript implementation
- **Hash Function**: SHA-256 with prefixes
- **Verification**: Client-side computation

### IoT Device
- **Processor**: Embedded system (implementation-specific)
- **Communication**: JSON-RPC/HTTPS to Sui Fullnode
- **Encryption**: SEAL SDK (local IBE encryption)

---

## Timing & Performance

| Operation | Duration | Component |
|-----------|----------|-----------|
| Device batch submission | ~65s | Device (60s collection + 5s processing) |
| Wallet connection | ~1-2s | Web App (dApp Kit) |
| Device registration | ~7s + user | Web App → Blockchain |
| Grant/revoke access | ~7s + user | Web App → Blockchain |
| SessionKey creation | ~1-2s + user | Web App (SEAL) |
| Batch decryption | ~2-3s | Web App → SEAL → Blockchain |
| 10 batches decrypt | ~25s | Web App (parallel: 3 concurrent) |
| Merkle verification | ~300ms | Web App (local computation) |

---

## Security Considerations

### Access Control
- **Whitelist-Based**: Only authorized users can decrypt batches
- **Real-Time Enforcement**: Access changes take effect immediately
- **Owner Control**: Device owner has full control over access grants/revokes
- **Cannot Revoke Owner**: Built-in safeguard prevents owner lockout

### Data Privacy
- **Encrypted at Rest**: All batches stored encrypted on blockchain
- **Threshold Decryption**: 2-of-3 servers required (no single point of failure)
- **SessionKey TTL**: 10-minute limit reduces misuse window
- **Wallet Signature**: Proves user ownership of address

### Data Integrity
- **Cumulative Merkle Roots**: Sequential chaining prevents tampering
- **Append-Only**: Cannot insert/remove batches without detection
- **Second Preimage Protection**: Hash prefixes prevent collision attacks
- **Blockchain Immutability**: On-chain roots provide tamper-evident audit trail

---

## Relationship to Other Documentation

### Compared to Sequence Diagrams
- **C4 Diagrams**: Static architecture (systems, containers, components)
- **Sequence Diagrams**: Dynamic behavior (message flows, timing, runtime interactions)

### Compared to User Flows
- **C4 Diagrams**: Technical architecture and component organization
- **User Flows**: User decision paths and business logic

### Integration
All three documentation types work together:
1. **C4 Diagrams** show static architecture (this document)
2. **User Flows** show user decision paths
3. **Sequence Diagrams** show technical implementation details

**Example - Device Registration**:
- C4 Component Diagram: Shows Device Management component, dApp Kit, Sui Client
- Sequence Diagram: Shows wallet signature flow, Move call, object creation
- User Flow: Shows user decision to register device, success/error paths

---

## File Structure

```
c4/
├── README.md                           # This file
├── system-context/
│   └── system.md                       # System context with IoT Provider, Data Consumer, Platform, Devices, Blockchain, SEAL
├── container/
│   ├── platform.md                     # Platform container (Web App only, no API/DB)
│   ├── iot-network.md                  # IoT Device with multi-sensor hardware and processor
│   └── sui-network.md                  # Sui Blockchain with Fullnode and Validator
└── component/
    ├── web-app.md                      # Web Application components (React, SDKs, utilities)
    └── sui-validation.md               # Move smart contracts (Registry module, on-chain objects)
```

---

## Usage for Master's Thesis

These C4 diagrams serve as architectural documentation for the thesis, demonstrating:

1. **Serverless Web3 Architecture**: Frontend-only dApp with direct blockchain integration
2. **Privacy-Preserving Design**: SEAL threshold encryption with on-chain access control
3. **Data Integrity System**: Cumulative Merkle root chaining for tamper-evident audit trail
4. **Move Smart Contracts**: Actual Move modules and on-chain object structure
5. **Real Implementation**: Not theoretical - shows actual technology stack and components
6. **Evolution from Design**: Documents architectural decisions and rationale

Each diagram includes:
- Actual technology choices (Next.js, @mysten/sui SDK, Move 2024)
- Real component names (Device Management, Access Management, etc.)
- Specific Move functions (add_device, submit_device_data, seal_approve)
- Integration patterns (SDK usage, wallet signatures, dynamic fields)
- Security mechanisms (whitelist, threshold encryption, Merkle verification)

---

## Diagram Format

All diagrams use **Mermaid C4 syntax** for consistency and renderability in markdown.

**Example**:
```mermaid
C4Context
    title System Context diagram for IoT Health Sui
    Person(user, "User", "Description")
    System(system, "System", "Description")
    Rel(user, system, "Uses", "HTTPS")
```

**Mermaid C4 Elements**:
- `Person`: Human actors (IoT Provider, Data Consumer)
- `System`: External systems (Sui Blockchain, SEAL Key Servers)
- `Container`: Technology containers (Web Application, Fullnode, Validator)
- `Component`: Internal components (React components, SDKs, Move functions)
- `Boundary`: Grouping related elements
- `Rel`: Relationships with labels and protocols

---

## Related Documentation

- **[Sequence Diagrams](../sequence-diagrams/)** - Runtime behavior and message flows
- **[User Flows](../user-flows/)** - User journeys and decision paths
- **[Smart Contract](../../smart-contract/iot_data_management/)** - Move implementation
- **[TypeScript Integrations](../../typescript-integrations/)** - Merkle tree and SEAL utilities
- **[Vercel App](../../vercel-app/)** - Next.js frontend implementation

---

## Notes

- All diagrams reflect **actual implementation** (not theoretical design)
- Architecture is **serverless Web3 dApp** (no backend API)
- All persistent data stored **on Sui blockchain** (no database)
- Encryption happens **client-side** (device and web app)
- Decryption requires **SEAL servers** (threshold decryption)
- Access control enforced **on-chain** (seal_approve policy)
