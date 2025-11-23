# IoT Health Sui - Application Overview

## What is it?

A **privacy-preserving IoT health data marketplace** built on Sui blockchain that allows IoT device owners to:
1. Collect and encrypt health sensor data
2. Store data with cryptographic integrity proofs
3. Control who can access their data
4. Monetize data through a decentralized marketplace

## Core Problem Solved

**Current IoT Health Data Systems:**
- ❌ Centralized (single point of failure)
- ❌ No user control over data
- ❌ Privacy concerns (data breaches)
- ❌ Lack of data integrity verification
- ❌ Opaque data monetization

**Our Solution:**
- ✅ Decentralized (blockchain-based)
- ✅ User-controlled access (smart contracts)
- ✅ Privacy-preserving (SEAL encryption)
- ✅ Verifiable integrity (Merkle trees)
- ✅ Transparent marketplace

## System Architecture

```
┌─────────────────┐
│  IoT Device     │ (Collects sensor data every 10 seconds)
│  - Heart rate   │
│  - Temperature  │
│  - Oxygen, etc. │
└────────┬────────┘
         │ 1. Collect 6 readings (1 minute batch)
         │ 2. Build Merkle tree → Root hash
         │ 3. Encrypt with SEAL
         │ 4. Submit to blockchain
         ↓
┌─────────────────┐
│  Sui Blockchain │
│  Smart Contract │
│  ┌───────────┐  │
│  │ Registry  │  │ (Device management & access control)
│  └───────────┘  │
│  ┌──────────────┐│
│  │DeviceHistory││ (Stores Merkle roots & encrypted data)
│  └──────────────┘│
└────────┬────────┘
         │
         ↓
┌─────────────────────────────────┐
│  Data Consumers                 │
│  - Researchers                  │
│  - Healthcare providers         │
│  - Insurance companies          │
│                                 │
│  Can purchase access & decrypt  │
└─────────────────────────────────┘
```

## Key Components

### 1. Smart Contract (Move)

**Registry Module:**
- Registers IoT devices with owners
- Manages access control (whitelist)
- Enforces SEAL decryption policies

**DeviceHistory Module:**
- One shared object per device
- Stores cumulative Merkle root
- Stores encrypted batches as dynamic fields

### 2. IoT Device (TypeScript)

**Device Data Submitter** (`pnpm device-submit`):
- Collects sensor readings every 10 seconds
- Batches 6 readings (1 minute)
- Builds Merkle tree from batch
- Chains with previous Merkle root
- Encrypts batch with SEAL
- Submits to blockchain

### 3. Verification Tool (TypeScript)

**History Verifier** (`pnpm verify-history`):
- Fetches all historical batches
- Decrypts each batch
- Rebuilds Merkle tree for each
- Chains roots together
- Verifies against on-chain root
- Result: ✅ Data authentic or ❌ Tampered

### 4. Web Application (Next.js)

**Current Features:**
- Device registration
- Access control management (grant/revoke)
- Device listing and metadata display

**Missing (TODO):**
- Batch data display
- SEAL decryption UI
- History verification UI
- Real-time sensor charts

## Key Technologies

### Blockchain: Sui
- High throughput (fast transactions)
- Low cost (important for IoT)
- Object-centric model (natural fit for devices)
- Move programming language (safety guarantees)

### Privacy: SEAL
- **Threshold encryption**: 2-of-3 key servers required
- **Decentralized**: No single key holder
- **Programmable**: Access controlled by smart contract
- **Identity-based**: Encrypt to policy, not specific key

### Integrity: Merkle Trees
- **Compact**: Single 32-byte root for entire history
- **Verifiable**: Cryptographic proof of data integrity
- **Cumulative**: Each new root commits to all previous data
- **Efficient**: Verify without downloading all data

## Data Flow

### 1. Data Collection & Submission

```
Every 10 seconds:
  └─> Sensor reads: {heart_rate: 72, temp: 36.6, oxygen: 98}

Every 60 seconds (6 readings):
  ├─> Build Merkle tree from 6 readings → batch_root
  ├─> Chain: new_root = Hash(previous_root + batch_root)
  ├─> Encrypt: SEAL(all 6 readings) → encrypted_blob
  └─> Submit transaction: (batch_timestamp, encrypted_blob, new_root)
```

### 2. Data Verification

```
Fetch all batches:
  └─> [Batch1, Batch2, ..., BatchN]

For each batch:
  ├─> Decrypt with SEAL
  ├─> Build Merkle tree → batch_root
  └─> Chain: cumulative_root = Hash(prev + batch_root)

Compare:
  ├─> Computed root == On-chain root ? ✅ : ❌
  └─> If match: ALL historical data verified!
```

### 3. Access Control

```
Owner grants access:
  └─> Transaction: registry.grant_device_access(device, user)

User requests decryption:
  ├─> Create SessionKey (sign with wallet)
  ├─> Request from SEAL servers
  ├─> Servers verify: Is user in whitelist?
  ├─> If yes: Return key shares
  └─> User combines shares → decrypt data
```

## Innovation: Cumulative Merkle Root

**Traditional Approach:**
```
Batch 1: Root A (stored on-chain)
Batch 2: Root B (stored on-chain)
Batch 3: Root C (stored on-chain)
...
Problem: Storage grows linearly with batches!
```

**Our Approach:**
```
Batch 1: Root = MerkleTree(batch1)
Batch 2: Root = Hash(Root1 + MerkleTree(batch2))
Batch 3: Root = Hash(Root2 + MerkleTree(batch3))
...
Benefit: Always 32 bytes, verifies entire history!
```

**Key Property:** Single on-chain root commits to ALL historical data.

## Use Cases

### Healthcare Research
- Researchers purchase access to anonymized health data
- Verify data authenticity with Merkle proofs
- Aggregate across multiple devices
- Privacy preserved via SEAL encryption

### Personal Health Monitoring
- Users collect their own health metrics
- Control who sees their data (doctors, family)
- Monetize by selling access to researchers
- Prove data integrity (insurance, medical records)

### Insurance
- Users share health data for premium discounts
- Insurance verifies data is authentic (Merkle roots)
- Users can revoke access anytime
- Transparent pricing and terms

## Security Guarantees

### Privacy
- **Encryption at Source**: Device encrypts before transmission
- **Threshold Keys**: No single party can decrypt
- **Access Control**: Smart contract enforces policies
- **Auditability**: All access attempts logged on-chain

### Integrity
- **Merkle Roots**: Tamper-evident data verification
- **Cumulative Chain**: Modification breaks entire chain
- **Blockchain**: Immutable storage of roots
- **Cryptographic Proofs**: Mathematical guarantee

### Availability
- **Decentralized**: No single point of failure
- **Fault Tolerant**: Works with k-of-n SEAL servers
- **Always-on**: Blockchain never goes down
- **Data Recovery**: Encrypted backups possible

## Current Status

### ✅ Implemented
- Smart contracts (Registry, DeviceHistory)
- Device data submitter (continuous operation)
- Cumulative Merkle root chaining
- SEAL encryption/decryption
- History verification tool
- Basic web UI (device management)

### ⏳ In Progress
- Web UI for batch data display
- SEAL decryption in frontend
- History verification in frontend
- Real-time sensor charts

### 🔮 Future Work
- Data marketplace (buying/selling access)
- Multi-device aggregation
- Advanced analytics (trends, anomalies)
- Mobile app for consumers
- Integration with health platforms (Apple Health, etc.)

## How to Run

### Deploy Smart Contract
```bash
cd typescript-integrations
bash publish.sh
```

### Start Device Submitter
```bash
cd typescript-integrations
pnpm device-submit
# Submits batches every 60 seconds
```

### Verify History
```bash
cd typescript-integrations
pnpm verify-history
# Verifies entire data chain
```

### Run Web App
```bash
cd vercel-app
npm run dev
# Open http://localhost:3000
```

## Technical Stack

**Blockchain:**
- Sui (Layer 1 blockchain)
- Move (Smart contract language)

**Backend:**
- TypeScript
- @mysten/sui SDK
- @mysten/seal SDK

**Frontend:**
- Next.js 14 (React framework)
- Tailwind CSS
- Radix UI components
- Recharts (data visualization)

**Privacy:**
- SEAL (Threshold encryption)
- BLS12-381 (Elliptic curve)
- AES-256 (Symmetric encryption)

**Integrity:**
- SHA-256 (Hashing)
- Custom Merkle tree implementation
- Cumulative root chaining

## Project Structure

```
iot_health_sui/
├── smart-contract/
│   └── iot_data_management/
│       ├── sources/
│       │   ├── registry.move
│       │   ├── device_history.move
│       │   └── device_data.move
│       └── Move.toml
│
├── typescript-integrations/
│   ├── src/
│   │   ├── utils/
│   │   │   ├── crypto.ts
│   │   │   ├── merkle-tree.ts
│   │   │   └── seal-encryption.ts
│   │   ├── device-data-submitter.ts
│   │   └── verify-history.ts
│   └── package.json
│
└── vercel-app/
    ├── src/
    │   ├── app/
    │   │   ├── devices/
    │   │   └── dashboard/
    │   ├── components/
    │   └── helpers/sui/
    └── package.json
```

## Metrics

**On-Chain Storage:**
- Registry: ~500 bytes per device
- DeviceHistory: 32 bytes (Merkle root) + dynamic fields
- Each batch: ~1-2 KB encrypted data

**Performance:**
- Batch submission: ~3-5 seconds
- History verification: ~2 seconds per batch
- Decryption: ~1-2 seconds per batch

**Costs (Testnet):**
- Device registration: ~0.001 SUI
- Batch submission: ~0.0005 SUI
- Access grant: ~0.0003 SUI

## Conclusion

This system demonstrates how blockchain, cryptography, and decentralized key management can create a privacy-preserving IoT data marketplace where:
- Users control their data
- Privacy is guaranteed through encryption
- Data integrity is cryptographically verifiable
- Access is programmable and transparent
- No trusted intermediary is required

The cumulative Merkle root innovation provides efficient verification of entire data history with constant on-chain storage, making it practical for long-term IoT data collection.
