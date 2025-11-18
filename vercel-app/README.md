# IoT Health Sui - Frontend Application

Next.js application for the IoT Health Sui privacy-preserving IoT data marketplace.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Package Manager**: pnpm

## Getting Started

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Run linter
pnpm lint
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Project Structure

```
src/
├── app/
│   ├── layout.tsx       # Root layout with metadata
│   ├── page.tsx         # Home page
│   └── globals.css      # Global styles with Tailwind
└── components/          # Reusable React components (to be added)
```

## Features

- Privacy-preserving IoT data visualization
- Sui blockchain wallet integration
- Merkle tree data verification
- SEAL decentralized key management

## Integration with TypeScript Utilities

This app integrates with the `typescript-integrations` package for:
- Merkle tree utilities
- SEAL encryption
- Device data processing

Copy the built distribution files from `typescript-integrations/dist/` to use in this application.

## Deployment

This application is configured for deployment on Vercel. Push to your repository and Vercel will automatically build and deploy.

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Sui Blockchain](https://sui.io)
- [Project Architecture](../../diagrams/README.md)
