# TypeScript Integrations

TypeScript package for IoT Health Sui Web3 functionality and blockchain interactions.

## Overview

Reusable TypeScript utilities and integrations designed to be copied into Vercel applications for Sui smart contract interactions.

## Setup

```bash
pnpm install
pnpm build
pnpm test
```

## Scripts

- `pnpm build` - Build distribution files
- `pnpm dev` - Watch mode for development
- `pnpm test` - Run Jest tests
- `pnpm test:watch` - Run tests in watch mode
- `pnpm typecheck` - Type checking without emit

## Structure

```
src/
├── index.ts          # Main exports
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
└── __tests__/        # Test files
```

## Usage

Code from this package is designed to be copied into Vercel applications as needed, ensuring compatibility with Next.js and Vercel deployment requirements.