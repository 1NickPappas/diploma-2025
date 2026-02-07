---
theme: default
title: Privacy-Preserving IoT Data Marketplace
info: |
  ## Master's Thesis Presentation
  Privacy-Preserving IoT Data Marketplace with Blockchain and Threshold Encryption

  Nikolaos Pappas
mermaid:
  theme: 'default'
highlighter: shiki
drawings:
  persist: false
transition: slide-left
colorSchema: light
fonts:
  sans: 'Inter'
  mono: 'Fira Code'
---

# Privacy-Preserving IoT Data Marketplace

## with Blockchain and Threshold Encryption

<br>

**Nikolaos Pappas**

Supervisor: Denazis Spyridon

<br>

Department of Electrical and Computer Engineering

University of Patras

<br>

January 2026

---

# The Problem

IoT data marketplaces face fundamental challenges:

| Problem | Impact |
|---------|--------|
| **Privacy** | Plaintext storage = honeypot for attackers |
| **Single Point of Failure** | One server down = all data inaccessible |
| **Opaque Access Control** | Must trust platform operators |
| **Data Integrity** | Tampering goes undetected |

<br>

<div class="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">

> **Research Question**: How can we build a decentralized IoT data marketplace with privacy, integrity, and programmable access control?

</div>

---

# Our Solution Overview

Three technologies solving three problems:

| Problem | Technology | How It Solves |
|---------|------------|---------------|
| Privacy + Access | **SEAL Threshold Encryption** | Data encrypted; 2-of-3 servers needed to decrypt |
| Integrity | **Cumulative Merkle Roots** | Chained hashes detect any tampering |
| Single Point of Failure | **Sui Blockchain** | Decentralized, immutable storage |

<br>

<v-click>

<div class="bg-green-50 p-3 rounded-lg text-center">

**Key Insight**: Combine blockchain-verified access control with threshold encryption for true decentralization

</div>

</v-click>

---

# System Architecture

<div class="flex justify-center">

```mermaid {scale: 0.75}
architecture-beta
    group iot_layer(cloud)[IoT Layer]
    group platform_layer(cloud)[Platform Layer]
    group blockchain_layer(cloud)[Blockchain Layer]
    group key_layer(cloud)[Key Management]

    service iot_device(server)[IoT Device] in iot_layer
    service web_app(internet)[Web Application] in platform_layer
    service sui_blockchain(database)[Sui Blockchain] in blockchain_layer
    service seal_servers(server)[SEAL Key Servers] in key_layer

    iot_device:R --> L:sui_blockchain
    iot_device:B --> T:seal_servers
    web_app:B --> T:sui_blockchain
    web_app:R --> L:seal_servers
    seal_servers:B --> T:sui_blockchain
```

</div>

<div class="bg-yellow-50 p-3 rounded-lg mt-4 text-center">

**Serverless**: No backend API, no database - all data on-chain

</div>

---

# Sui Blockchain - Why Not Ethereum?

| Feature | Ethereum | Sui |
|---------|----------|-----|
| **Finality** | 12-13 min | **~400ms** |
| **Cost** | $0.50-$50+ | **~$0.001** |
| **Throughput** | 15-30 TPS | **100,000+ TPS** |
| **Data Model** | Account-based | **Object-centric** |

<br>

<v-click>

<div class="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">

**Key Insight**: Each IoT device = independent on-chain object. No contention, parallel processing enabled.

</div>

</v-click>

---

# SEAL Threshold Encryption

**How it works:**

<v-clicks>

- **Identity-Based Encryption** (Boneh-Franklin IBE) using BLS12-381 curve
- **2-of-3 threshold**: Any 2 key servers can cooperate to decrypt
- **Blockchain-gated**: Smart contract must approve access first

</v-clicks>

<br>

<v-click>

<div class="bg-red-50 p-4 rounded-lg border-l-4 border-red-500">

**Security Guarantee**: Neither smart contracts NOR key servers can decrypt alone. Both must cooperate.

</div>

</v-click>

<v-click>

<div class="mt-4 text-sm">

**Decryption Flow:**
1. User requests decryption from SEAL key servers
2. Key servers call `seal_approve` on smart contract
3. Smart contract checks whitelist → Approved/Denied
4. If approved: 2-of-3 key shares combined → Decrypted data returned

</div>

</v-click>

---

# Cumulative Merkle Root Chaining

**Problem**: Standard Merkle trees verify batches, not history

<br>

**Solution** (inspired by Git's commit chaining):

<div class="bg-gray-100 p-4 rounded-lg font-mono text-lg text-center">

$$\text{Root}_n = H(\text{Root}_{n-1} \parallel H(\text{Batch}_n))$$

</div>

<br>

<v-click>

**Benefits:**

- Detects insertion, deletion, and reordering attacks
- Any tampering invalidates all subsequent roots
- Provides append-only guarantee for sensor data streams
- O(n) client-side verification

</v-click>

---

# Smart Contract Design

**Move modules:**

```
iot_data_management/
├── init.move           # Registry creation
├── registry.move       # Device + Access control
└── device_history.move # Merkle roots + batches
```

<br>

**Key function - SEAL policy enforcement:**

```move
entry fun seal_approve(
    id: vector<u8>,
    device: address,
    registry: &Registry,
    ctx: &TxContext
) {
    assert!(check_policy(ctx.sender(), device, id, registry), ENoAccess);
}
```

<v-click>

<div class="bg-yellow-50 p-3 rounded-lg mt-4">

SEAL key servers call this function to verify access before decrypting

</div>

</v-click>

---

# Data Flow

**Device → Blockchain:**

1. Collect sensor readings (every 10 seconds)
2. Build Merkle tree from batch (60 snapshots)
3. Chain with previous root: $\text{Root}_n = H(\text{Root}_{n-1} \parallel H_{\text{batch}})$
4. Encrypt with SEAL (identity-based encryption)
5. Submit encrypted batch + cumulative root to Sui blockchain

<br>

**Consumer → Data:**

1. Request decryption from SEAL key servers
2. Key servers call `seal_approve` on-chain
3. Smart contract checks whitelist: Approved/Denied
4. If approved: 2-of-3 key shares combined → Data decrypted
5. Verify Merkle root matches on-chain root

---
layout: two-cols
---

# Application Demo

<img src="../thesis/images/implementation/03-dashboard.png" class="h-44 rounded shadow" />

**Dashboard**: Device cards with status

<img src="../thesis/images/implementation/04-device-registration.png" class="h-44 rounded shadow mt-4" />

**Device Registration**: Address, name, sensors

::right::

<div class="ml-4">

<img src="../thesis/images/implementation/09-sensor-charts.png" class="h-44 rounded shadow" />

**Sensor Charts**: Decrypted time-series data

<img src="../thesis/images/implementation/10-merkle-verification.png" class="h-44 rounded shadow mt-4" />

**Merkle Verification**: Computed vs on-chain root

</div>

---

# Test Coverage

| Category | Tests | Coverage |
|----------|-------|----------|
| **Move Contracts** | 35 | **95.90%** |
| **TypeScript Utils** | 57 | **92%** |

<br>

<div class="grid grid-cols-2 gap-4">

<div>

**Move Test Categories:**
- Init Tests: 2
- Registry Tests: 9
- Device History Tests: 5
- E2E Tests: 19

</div>

<div>

<img src="../thesis/images/evaluation/move-test-output.png" class="rounded shadow h-48" />

</div>

</div>

---

# Gas Costs & Economics

**Transaction costs (Mainnet estimates):**

| Operation | Cost (USD) |
|-----------|------------|
| Add Device | $0.015 |
| Grant Access | $0.001 |
| Submit Batch | **$0.016** |

<br>

<v-click>

**Monthly cost projection:**

| Scenario | Cost |
|----------|------|
| 1 device, hourly batches | **~$11.40** |
| 10 devices, hourly | ~$113.40 |
| 100 devices, hourly | ~$1,134 |

</v-click>

<v-click>

<div class="bg-green-50 p-3 rounded-lg mt-4">

**Economically viable** for real-world IoT deployments

</div>

</v-click>

---

# Security Properties

| Property | Mechanism | Protection |
|----------|-----------|------------|
| **Confidentiality** | SEAL 2-of-3 threshold | Single server can't decrypt |
| **Access Control** | `seal_approve` on-chain | Cryptographic enforcement |
| **Integrity** | Merkle chaining | Detects tampering |
| **Authentication** | Ed25519 signatures | Only device can submit |

<br>

<v-click>

**Threat Mitigation:**
- **External attacker**: Only sees encrypted blobs on-chain
- **Malicious consumer**: Blocked by smart contract whitelist
- **Compromised key server**: 2-of-3 threshold protects
- **Blockchain observer**: Metadata visible, but no plaintext

</v-click>

---

# Contributions

<div class="grid grid-cols-2 gap-4">

<div class="bg-blue-50 p-4 rounded-lg">
  <h3 class="font-bold text-blue-700">1. Blockchain-Gated Threshold Decryption</h3>
  <p class="text-sm mt-2">First SEAL + Sui integration for IoT data marketplaces</p>
</div>

<div class="bg-green-50 p-4 rounded-lg">
  <h3 class="font-bold text-green-700">2. Cumulative Merkle Root Chaining</h3>
  <p class="text-sm mt-2">Novel integrity verification for append-only streams</p>
</div>

<div class="bg-purple-50 p-4 rounded-lg">
  <h3 class="font-bold text-purple-700">3. Serverless Web3 Architecture</h3>
  <p class="text-sm mt-2">No backend API, no database - all on-chain</p>
</div>

<div class="bg-orange-50 p-4 rounded-lg">
  <h3 class="font-bold text-orange-700">4. Cost-Effective Implementation</h3>
  <p class="text-sm mt-2">~$0.016/batch, ~400ms finality</p>
</div>

</div>

<br>

**Future Work:** Walrus decentralized storage, NFT-gated access rights, payment integration

---
layout: center
class: text-center
---

# Thank You

<div class="mt-6">

<div class="bg-gradient-to-br from-blue-100 to-purple-100 p-6 rounded-lg inline-block">

> **Privacy-preserving IoT data marketplaces are technically feasible and economically viable.**

</div>

</div>

<br>

## Questions?

<br>

**Nikolaos Pappas**

npappas@ece.upatras.gr

<br>

<div class="text-sm text-gray-500">

Department of Electrical and Computer Engineering | University of Patras

</div>
