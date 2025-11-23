# IoT Health Sui

Privacy-preserving IoT health data marketplace built on Sui blockchain with SEAL encryption and Merkle tree verification.

> **Master's Thesis Project** - Diploma thesis on blockchain-based IoT data management with cryptographic privacy guarantees.

## Overview

This system enables secure IoT device data sharing through:
- **SEAL Encryption**: Decentralized threshold encryption for access control
- **Merkle Trees**: Cryptographic proof of data integrity without exposing raw data
- **Sui Blockchain**: Immutable storage of Merkle roots and access policies
- **Next.js Frontend**: Device management and data decryption interface

## Project Structure

```
iot_health_sui/
├── smart-contract/           # Sui Move smart contracts
│   └── iot_data_management/  # Core contract (registry, encryption, batches)
├── typescript-integrations/  # Merkle tree & SEAL utilities
│   ├── src/
│   │   ├── utils/            # Crypto, Merkle tree, device processor
│   │   ├── __tests__/        # Jest test suite (57 tests, 92% coverage)
│   │   └── *.ts              # Device submitter, history verifier
│   └── package.json
├── vercel-app/               # Next.js frontend application
│   ├── src/
│   │   ├── app/              # Pages (dashboard, devices, device detail)
│   │   ├── components/       # UI components
│   │   ├── helpers/          # Sui & Merkle helpers
│   │   └── utils/            # Crypto & Merkle tree utilities
│   └── package.json
└── diagrams/                 # C4 architecture diagrams
```

## Quick Start

### Frontend Application

```bash
cd vercel-app
npm install
npm run dev
```

Access at `http://localhost:3000`

Build for production:
```bash
npm run build
npm start
```

### TypeScript Integrations (Jest Tests)

```bash
cd typescript-integrations
pnpm install

# Run tests
pnpm test              # Run all tests
pnpm test:watch        # Watch mode
pnpm test:coverage     # With coverage report

# Other commands
pnpm build             # Build utilities
pnpm typecheck         # Type checking
pnpm check-all         # All checks (typecheck + build + test + coverage)
```

### Smart Contracts

```bash
cd smart-contract/iot_data_management
sui move build
sui move test
```

## Key Features

- **Device Registration**: Register IoT devices on-chain with metadata
- **Batch Submission**: Submit encrypted sensor data batches (6 readings per batch)
- **SEAL Decryption**: Decrypt data with wallet signature authorization
- **Merkle Verification**: Verify data integrity against blockchain root
- **Access Management**: Whitelist-based access control for data consumers

## Technology Stack

- **Blockchain**: Sui (Move language)
- **Encryption**: SEAL (Sui Encryption And Listing) with threshold encryption
- **Frontend**: Next.js 15, React 19, TailwindCSS
- **Wallet**: Sui dApp Kit
- **Testing**: Jest (TypeScript integrations)
- **Package Manager**: pnpm (integrations), npm (vercel-app)

## License

MIT License - See [LICENSE](LICENSE) file for details

---

*Master's Thesis Project - Building privacy-preserving IoT infrastructure on blockchain*
