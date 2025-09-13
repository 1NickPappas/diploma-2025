# TypeScript Integrations Runbook

This runbook provides operational guidance for maintaining and troubleshooting the TypeScript integrations package.

## Quick Health Check

```bash
# Run all validation checks
pnpm --dir typescript-integrations check-all
```

This command runs: typecheck → build → test → coverage in sequence. If any step fails, the entire process stops.

## Development Workflow

### Initial Setup
```bash
# Install dependencies
pnpm --dir typescript-integrations install

# Verify everything works
pnpm --dir typescript-integrations check-all
```

### Active Development
```bash
# Start development mode (watch for changes)
pnpm --dir typescript-integrations dev

# Run tests in watch mode
pnpm --dir typescript-integrations test:watch
```

### Pre-commit Verification
```bash
# Clean build and full validation
pnpm --dir typescript-integrations clean
pnpm --dir typescript-integrations check-all
```

## Troubleshooting

### TypeScript Errors

**Problem**: `error TS6059: File 'X' is not under 'rootDir'`
**Solution**: Check tsconfig.json `include`/`exclude` patterns. Config files should be excluded.

**Problem**: `error TS5074: Option '--incremental' can only be specified...`
**Solution**: Remove `incremental: true` from tsconfig.json when using tsup.

### Build Errors

**Problem**: `DTS Build error` during tsup build
**Solution**:
1. Check TypeScript compilation first: `pnpm typecheck`
2. Ensure all imported modules have proper exports
3. Verify tsconfig.json settings are compatible with tsup

### Test Errors

**Problem**: `File 'X' is not a module`
**Solution**: Add `export {}` to empty TypeScript files to make them valid modules.

### Coverage Issues

**Problem**: Low or incorrect coverage reporting
**Solution**: Check jest.config.js `collectCoverageFrom` patterns match your source structure.

## Build Outputs

After successful build, verify these files exist:
```
dist/
├── index.js         # CommonJS build
├── index.js.map     # CommonJS source map
├── index.mjs        # ESM build
├── index.mjs.map    # ESM source map
├── index.d.ts       # TypeScript declarations (CJS)
└── index.d.mts      # TypeScript declarations (ESM)
```

## Integration with Vercel Apps

### Copy-Paste Approach
1. Build the package: `pnpm build`
2. Copy relevant files from `dist/` to your Vercel app
3. Import using the appropriate format (ESM/CJS)

### Compatibility Requirements
- Target: ES2022
- Module formats: CommonJS + ESM
- TypeScript declarations included
- Source maps for debugging

## Configuration Files

### Key Files
- `package.json` - Scripts and dependencies
- `tsconfig.json` - TypeScript compilation settings
- `tsup.config.ts` - Build configuration
- `jest.config.js` - Test configuration
- `.prettierrc` - Code formatting

### Important Settings
- `tsconfig.json`: `rootDir: "./src"`, no `incremental`
- `tsup.config.ts`: Dual format output (cjs/esm)
- `jest.config.js`: ts-jest preset for TypeScript support