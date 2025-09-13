# TypeScript Integrations Runbook

This runbook provides operational guidance for maintaining and troubleshooting the TypeScript integrations package, with special focus on Merkle tree operations for IoT data privacy.

## Quick Health Check

```bash
# Run all validation checks
pnpm --dir typescript-integrations check-all

# Test Merkle tree functionality
pnpm --dir typescript-integrations demo
```

This command runs: typecheck → build → test → coverage in sequence. If any step fails, the entire process stops.

## Development Workflow

### Initial Setup
```bash
# Install dependencies
pnpm --dir typescript-integrations install

# Verify everything works
pnpm --dir typescript-integrations check-all

# See Merkle tree demo
pnpm --dir typescript-integrations demo
```

### Active Development
```bash
# Start development mode (watch for changes)
pnpm --dir typescript-integrations dev

# Run tests in watch mode (55 tests)
pnpm --dir typescript-integrations test:watch

# Interactive demo for testing changes
pnpm --dir typescript-integrations demo
```

### Pre-commit Verification
```bash
# Clean build and full validation
pnpm --dir typescript-integrations clean
pnpm --dir typescript-integrations check-all
```

## Merkle Tree Operations

### Quick API Reference

**BatchProcessor** - Real-time IoT data collection
```typescript
import { BatchProcessor } from './utils/batch-processor'

const processor = new BatchProcessor(
  100,    // Max readings per batch
  600000, // 10 minute timeout
  (metadata) => console.log('Batch ready:', metadata.merkleRoot)
)

// Add IoT readings
processor.addReading({
  deviceId: 'sensor-001',
  timestamp: Date.now(),
  sensorType: 'temperature',
  value: 23.5,
  unit: '°C',
  sequence: 1
})

// Force process current batch
const metadata = processor.processBatch()

// Generate proof for specific reading
const proof = processor.generateProof(reading, batchId)
```

**MerkleTree** - Direct tree operations
```typescript
import { MerkleTree } from './utils/merkle-tree'

// Create tree from readings
const tree = new MerkleTree(sensorReadings)
const rootHash = tree.getRootHash() // Store on blockchain

// Generate proof
const proof = tree.generateProof(specificReading)

// Verify proof (static method)
const result = MerkleTree.verifyProof(reading, proof)
console.log('Valid:', result.isValid)
```

### Testing IoT Scenarios

**Healthcare Data Privacy**
```bash
# Run demo to see patient data scenario
pnpm demo

# Test with healthcare-specific data
node -e "
const { BatchProcessor } = require('./dist/index.js');
const processor = new BatchProcessor(5, 30000);
processor.addReading({
  deviceId: 'patient-001-heart',
  timestamp: Date.now(),
  sensorType: 'heart_rate',
  value: 72,
  unit: 'bpm',
  sequence: 1
});
console.log('Status:', processor.getCurrentBatchStatus());
"
```

**Industrial IoT Testing**
```bash
# Test batch processing with multiple sensors
node -e "
const { BatchProcessor } = require('./dist/index.js');
const processor = new BatchProcessor(3, 10000,
  (meta) => console.log('Batch processed:', meta.batchId)
);

// Simulate factory sensors
['temp-A1', 'pressure-B2', 'flow-C3'].forEach((id, i) => {
  processor.addReading({
    deviceId: id,
    timestamp: Date.now() + i * 1000,
    sensorType: 'industrial',
    value: 100 + i * 10,
    unit: 'units',
    sequence: i + 1
  });
});
"
```

## Troubleshooting

### Merkle Tree Issues

**Problem**: `Cannot create Merkle tree with empty readings array`
**Solution**: Ensure you have at least one sensor reading before creating a tree.
```typescript
// Wrong
const tree = new MerkleTree([])

// Correct
if (readings.length > 0) {
  const tree = new MerkleTree(readings)
}
```

**Problem**: `Reading not found in tree` when generating proof
**Solution**: The exact reading must exist in the tree. Verify deviceId, timestamp, value, etc. match exactly.
```typescript
// Debug: Check if reading exists
const leafHash = hashLeaf(reading)
console.log('Looking for leaf:', leafHash)
```

**Problem**: Proof verification fails (`computedRoot !== proof.root`)
**Solution**:
1. Verify the reading hasn't been tampered with
2. Check that proof was generated from the same tree
3. Ensure consistent hashing (same order of fields)

**Problem**: Batch IDs are not unique
**Solution**: This should not happen with current implementation (uses randomness), but if it does:
```typescript
// Force different timestamps
await new Promise(resolve => setTimeout(resolve, 10))
const metadata2 = processor.processBatch()
```

**Problem**: Memory issues with large batches
**Solution**: Use batch cleanup and reasonable batch sizes
```typescript
// Clean old batches regularly
processor.clearOldBatches(10) // Keep only 10 most recent

// Use smaller batch sizes for memory-constrained environments
const processor = new BatchProcessor(50, 300000) // 50 readings max
```

### Performance Issues

**Problem**: Slow proof generation for large trees
**Solution**: Merkle trees are O(log n) so this shouldn't happen, but if it does:
- Check tree depth: `tree.getLeafCount()`
- Consider batch size limits
- Profile with: `console.time('proof')` and `console.timeEnd('proof')`

**Problem**: High memory usage
**Solution**:
1. Use `processor.clearOldBatches(keepCount)` regularly
2. Reduce batch timeout for faster processing
3. Call `processor.destroy()` when done

### Integration Issues

**Problem**: Vercel deployment fails with crypto imports
**Solution**: Ensure Node.js crypto module is available:
```typescript
// In Vercel, crypto should work but if not:
import { webcrypto } from 'crypto'
// Use webcrypto for browser compatibility
```

**Problem**: Import errors in production build
**Solution**: Use the correct distribution format:
```typescript
// ESM (recommended for modern apps)
import { BatchProcessor } from './integrations/index.mjs'

// CommonJS (for older setups)
const { BatchProcessor } = require('./integrations/index.js')
```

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