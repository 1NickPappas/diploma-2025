# Decentralized IoT Data Management

Privacy-preserving IoT data marketplace built on Sui blockchain with SEAL threshold encryption and Merkle tree verification.

> **Master's Thesis Project** - Diploma thesis on blockchain-based IoT data management with cryptographic privacy guarantees.

## Demo

[▶️ Watch Demo Video](https://github.com/1NickPappas/diploma-2025/raw/main/dipl-demo.mp4)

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
│   └── iot_data_management/  # Core contract (35 tests, 95.90% coverage)
│       ├── sources/          # init, registry, device_history modules
│       └── tests/            # Unit & E2E tests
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
├── thesis/                   # Master's thesis documentation
│   ├── chapters/             # Thesis chapters (Quarto markdown)
│   ├── images/               # Figures and diagrams
│   ├── _quarto.yml           # Quarto configuration
│   └── references.bib        # BibTeX references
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
sui move coverage summary
```

### Thesis Document

The thesis is written in [Quarto](https://quarto.org/) markdown and rendered to PDF with academic formatting (IEEE citations, LaTeX output).

```bash
cd thesis

# Render full thesis to PDF
quarto render

# Render single chapter
quarto render chapters/05-evaluation.qmd

# Preview with live reload
quarto preview
```

**Output**: `thesis/_output/Privacy-Preserving-IoT-Data-Marketplace.pdf`

**Requirements**:
- [Quarto CLI](https://quarto.org/docs/get-started/) (v1.4+)
- LaTeX distribution (TeX Live, MiKTeX, or TinyTeX)
- Mermaid for diagram rendering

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
- **Testing**: Jest (TypeScript), Move test framework (smart contracts)
- **Documentation**: Quarto with LaTeX/PDF output
- **Package Manager**: pnpm (integrations), npm (vercel-app)

## License

MIT License - See [LICENSE](LICENSE) file for details

---

*Master's Thesis Project - Decentralized IoT data management with privacy-preserving blockchain infrastructure*
