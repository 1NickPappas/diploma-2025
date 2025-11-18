# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

IoT Health Sui is a privacy-preserving IoT data marketplace that combines single IoT device monitoring with Sui blockchain technology and SEAL decentralized key management. The project implements a secure, decentralized architecture where IoT providers can share encrypted sensor data with data consumers through programmable access control policies, while maintaining data integrity through Merkle tree verification on the blockchain.

**Repository Structure:**
- `smart-contract/`: Sui Move smart contracts (iot_data_management + template packages)
- `typescript-integrations/`: Merkle tree and SEAL encryption utilities (copy-paste integration)
- `vercel-app/`: Next.js frontend application
- `diagrams/`: C4 architecture diagrams and documentation

## Architecture

The system implements a comprehensive IoT data marketplace with the following key components:

### Core Architecture (C4 Model)
- **IoT Device**: Single multi-sensor device (2 sensors + device processor) that collects data every 10 seconds and creates Merkle proofs every 10 minutes
- **IoT Sui Platform**: Central marketplace with Web Application, API Application, and Database
- **SEAL Key Servers**: Distributed key management (Ruby Nodes, NodeInfra, Enoki) for decentralized encryption/decryption
- **Sui Blockchain Network**: Stores Merkle roots and SEAL access policies through Fullnode and Validator nodes

### Implementation Layers
1. **Web Application**: React/Next.js with SEAL SDK integration, Sui dApp Kit for wallet connection, and @mysten/sui SDK for blockchain interactions
2. **API Application**: Manages SEAL encryption, Merkle tree generation, and IoT data processing
3. **Smart Contract Layer**: Move packages defining SEAL access policies and Merkle root storage
4. **Integration Layer** (`typescript-integrations/`): DeviceProcessor architecture with 60-snapshot verification system

## Package Management

This project uses **pnpm** as the package manager. Always use pnpm commands when working with Node.js dependencies.

## Common Commands

### Smart Contracts (Sui Move)
```bash
# Build all contracts from project root
cd smart-contract && sui move build

# Test all contracts
cd smart-contract && sui move test

# Build specific contracts
cd smart-contract/iot_data_management && sui move build
cd smart-contract/template && sui move build

# Deploy contracts
sui client publish --gas-budget 20000000
```

### TypeScript Integrations
```bash
# Setup and build
cd typescript-integrations
pnpm install
pnpm build

# Development workflow
pnpm dev                # Watch mode for development
pnpm typecheck         # Type checking without emit
pnpm test              # Run Jest tests (57 tests, 92% coverage)
pnpm test:watch        # Run tests in watch mode
pnpm test:coverage     # Generate coverage report
pnpm check-all         # Run all checks (typecheck + build + test + coverage)
pnpm clean             # Remove dist directory

# Run single test file
pnpm test crypto.test.ts
pnpm test merkle-tree.test.ts
pnpm test device-processor.test.ts
pnpm test seal-encryption.test.ts

# Demo commands
pnpm demo              # Run device processor demo
pnpm demo-2            # Run 60-snapshot verification demo
```

### Frontend Application
```bash
# Development
cd vercel-app
npm install
npm run dev            # Start development server

# Build and deploy
npm run build          # Production build
npm run start          # Start production server
```

## Development Workflow

### Current Status (Latest Implementation)
1. **DeviceProcessor Architecture**: Single-device, multi-sensor architecture with 10-second data collection and 10-minute Merkle batching
2. **SEAL Integration**: Comprehensive integration across all C4 architecture levels for decentralized key management
   - SEAL encryption utilities in `typescript-integrations/src/utils/seal-encryption.ts`
   - Identity-based encryption with Boneh-Franklin IBE
   - Key server integration for distributed key management
3. **Verification System**: 60-snapshot historical data verification (1 device → 60 snapshots → 240 readings → 1 Merkle root)
4. **C4 Documentation**: Complete architectural diagrams from System Context to Component levels

### Development Flow
1. **Smart Contract Development**: Define SEAL access policies and Merkle storage in Move packages
2. **TypeScript Integration Development**: Implement DeviceProcessor and SEAL SDK integration utilities
3. **Frontend Integration**: React components with SEAL Service, Web3 Wallet Service, and Blockchain Service
4. **Testing**: Comprehensive test suite with Merkle tree verification and data integrity validation

## Key Design Patterns

### SEAL Decentralized Key Management
- **Identity-Based Encryption**: Uses Boneh-Franklin IBE with BLS12-381 curve for secure data encryption
- **Threshold Encryption**: 2-of-3 or 3-of-5 key server configurations for fault tolerance
- **Programmable Access Control**: Move smart contracts define granular access policies for IoT data
- **Key Server Selection**: Choose from verified providers (Ruby Nodes, NodeInfra, Enoki, etc.)

### DeviceProcessor Architecture
- **Single Device Focus**: One IoT device with multiple sensors (heart rate, temperature, etc.)
- **10-Second Data Collection**: Continuous sensor reading collection every 10 seconds
- **10-Minute Merkle Batching**: 60 snapshots (240 readings) create one Merkle root for blockchain storage
- **Privacy-Preserving**: SEAL encryption before data transmission to platform

### Verification System
- **60-Snapshot Model**: Historical data verification using 60 snapshots per 10-minute batch
- **Merkle Proof Generation**: Cryptographic proofs for data integrity verification
- **Blockchain Integration**: Merkle roots stored on Sui blockchain for tamper-evident verification

### Copy-Paste Integration Pattern
The `typescript-integrations` package is specifically designed for copy-paste integration rather than npm installation. Code should be built with `tsup` and the resulting distribution files copied into Vercel applications to ensure compatibility with Next.js and Vercel deployment requirements.

### Smart Contract Module Structure
The `smart-contract/iot_data_management/` package contains multiple Move modules:
- `iot_data_management.move`: Core module with main contract logic
- `device_data.move`: Device state management with ownership tracking
- `registry.move`: Device and provider registration system
- `access_data_ticket.move`: Access control for data consumers
- `private_data.move`: Private data management with SEAL integration
- `init.move`: Module initialization logic

All modules use **Move 2024 Edition** (`edition = "2024.beta"` in Move.toml).

### TypeScript Utilities Structure
The `typescript-integrations/src/utils/` directory contains core privacy-preserving utilities:
- `crypto.ts`: Cryptographic hashing with second preimage attack prevention (leaf/internal node prefixes)
- `merkle-tree.ts`: Complete Merkle tree implementation for data integrity verification
- `device-processor.ts`: Single-device, multi-sensor data collection with 10s/10min batching
- `seal-encryption.ts`: SEAL SDK integration for identity-based encryption and key management
- `index.ts`: Utility exports

All utilities have comprehensive test coverage (92%+) in `src/__tests__/`.

## Diagrams and Documentation

The `diagrams/` directory contains comprehensive C4 architectural documentation:

### C4 Architecture Diagrams
- **System Context** (`c4/system-context/`): High-level view showing IoT Device, IoT Sui Platform, SEAL Key Servers, and Sui Blockchain Network
- **Container Diagrams** (`c4/container/`):
  - `platform.md`: IoT Sui Platform containers (Web App, API App, Database)
  - `iot-network.md`: IoT Device internal structure (sensors + processor)
  - `sui-network.md`: Sui Blockchain Network (Fullnode + Validator)
- **Component Diagrams** (`c4/component/`):
  - `web-app.md`: Web Application components with React boundaries and SDK services
  - `sui-validation.md`: Sui blockchain validation services with smart contracts

### Key Architectural Elements
- **React Components**: Authentication, Data Visualization, Blockchain Verification
- **SDK Services**: Web3 Wallet (Sui dApp Kit), Blockchain Service (@mysten/sui), SEAL Service (@mysten/seal)
- **Smart Contracts**: Access Policies and Merkle Storage (Move packages)
- **External Systems**: SEAL Key Servers and Sui Blockchain Network