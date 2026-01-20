---
theme: default
title: IoT Health Sui - Privacy-Preserving Data Marketplace
info: |
  ## IoT Health Sui
  Privacy-preserving IoT data marketplace using Sui blockchain and SEAL encryption.
mermaid:
  theme: 'default'
highlighter: shiki
drawings:
  persist: false
transition: slide-left
---

# IoT Health Sui

## Privacy-Preserving IoT Data Marketplace

<br>

Combining IoT monitoring with Sui blockchain and SEAL decentralized key management

---

# System Architecture

```mermaid
graph TB
    subgraph "IoT Layer"
        D[IoT Device]
        S1[Sensor 1]
        S2[Sensor 2]
    end

    subgraph "Platform"
        WA[Web Application]
        API[API Application]
        DB[(Database)]
    end

    subgraph "Blockchain"
        SUI[Sui Network]
        SEAL[SEAL Key Servers]
    end

    S1 --> D
    S2 --> D
    D -->|Encrypted Data| API
    API --> DB
    API -->|Merkle Roots| SUI
    WA --> API
    WA -->|Access Control| SEAL
    SEAL -->|Key Shares| WA
```

---

# Data Flow

```mermaid
sequenceDiagram
    participant IoT as IoT Device
    participant API as API Server
    participant SEAL as SEAL Servers
    participant SUI as Sui Blockchain

    IoT->>IoT: Collect sensor data (10s intervals)
    IoT->>IoT: Build Merkle tree (60 snapshots)
    IoT->>API: Send encrypted data
    API->>SUI: Store Merkle root
    API->>SEAL: Register access policy

    Note over IoT,SUI: Privacy preserved throughout
```

---

# Key Components

<v-clicks>

- **SEAL Encryption**: Identity-based encryption with BLS12-381 curve
- **Merkle Trees**: 60-snapshot verification system
- **Sui Smart Contracts**: Access policies and Merkle storage
- **Threshold Encryption**: 2-of-3 or 3-of-5 key server configurations

</v-clicks>

---

# Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React / Next.js |
| Blockchain | Sui Move |
| Encryption | SEAL SDK |
| Verification | Merkle Trees |

---

# Questions?

<br>

Thank you for your attention!

