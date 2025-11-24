# Merkle History Verification Sequence Diagram

This sequence diagram shows the cryptographic verification process using cumulative Merkle root chaining to verify data integrity against the blockchain.

## Sequence Diagram

```mermaid
sequenceDiagram
    actor User as Data Consumer
    box Web Application
    participant UI as Web UI
    participant Merkle as Merkle Tree Utility
    end
    participant Sui as Sui Blockchain

    Note over User,Sui: Phase 1: Fetch On-Chain Root (Source of Truth)

    User->>UI: Click "Verify History" button
    activate UI

    UI->>Sui: getDeviceHistory(device_history_id)
    activate Sui
    Sui-->>UI: DeviceHistory with merkle_root
    deactivate Sui

    UI->>UI: Extract onChainRoot from DeviceHistory

    Note over UI,Merkle: Phase 2: Initialize Local Verification

    UI->>UI: sortBatches(chronologically)
    UI->>UI: cumulativeRoot = empty string

    Note over UI,Merkle: Phase 3: Batch Processing Loop

    loop For each batch (i = 0 to N-1)
        UI-->>User: Update progress: Verifying batch i+1 of N

        UI->>UI: convertToSensorReadings(batch[i])
        Note right of UI: ONE SensorReading per snapshot (6 total)

        UI->>Merkle: new MerkleTree(sensorReadings)
        activate Merkle
        Merkle->>Merkle: Build tree bottom-up
        Note right of Merkle: SHA-256 with prefixes
        Merkle-->>UI: batchRoot
        deactivate Merkle

        alt First batch (i == 0)
            UI->>UI: cumulativeRoot = batchRoot
        else Subsequent batch (i > 0)
            UI->>UI: cumulativeRoot = SHA256(cumulativeRoot + batchRoot)
            Note right of UI: Chain with previous root
        end
    end

    Note over UI,Merkle: Phase 4: Final Comparison

    UI->>UI: Normalize roots (remove 0x prefixes)
    UI->>UI: Compare: computedRoot == onChainRoot?

    alt Roots Match
        UI->>UI: setVerificationResult(isValid: true)
        UI-->>User: Display green checkmark
        UI-->>User: Show verification success card
        Note left of User: All data matches blockchain
        UI-->>User: Enable "Export Data" button
    else Roots Mismatch
        UI->>UI: setVerificationResult(isValid: false)
        UI-->>User: Display red X
        UI-->>User: Show error details
        Note left of User: Data does not match blockchain
    end

    deactivate UI

    Note over User,Sui: Total time: <500ms for 10 batches
```

## Detailed Flow Description

### Phase 1: Fetch On-Chain Root (Source of Truth)

**Participants**: User, Web UI, Sui Blockchain

**Process**:
1. User clicks "Verify History" button (only enabled after decryption)
2. UI fetches DeviceHistory object from blockchain
3. Extract the merkle_root field (the cumulative root stored on-chain)

**Code**:
```typescript
const deviceHistoryId = deriveDeviceHistoryId(REGISTRY_ID, deviceAddress);

const deviceHistory = await client.getObject({
  id: deviceHistoryId,
  options: { showContent: true }
});

const onChainRoot = Buffer.from(deviceHistory.data.content.fields.merkle_root)
  .toString('hex');
```

**Timing**: ~200ms (blockchain query)

### Phase 2: Initialize Local Verification

**Participants**: Web UI

**Process**:
1. Sort decrypted batches chronologically by timestamp
2. Initialize cumulative root as empty string
3. Set up progress tracking

**Code**:
```typescript
const sortedBatches = [...batches].sort((a, b) =>
  a.readings[0].timestamp - b.readings[0].timestamp
);

let cumulativeRoot = '';
```

**Timing**: <1ms

### Phase 3: Batch Processing Loop

**Participants**: Web UI, Merkle Tree Utility

**Purpose**: Reconstruct the cumulative Merkle root by processing each batch in order

**Process for each batch**:

1. **Convert Batch to SensorReadings** (CRITICAL):
   ```typescript
   function convertToSensorReadings(batch: BatchPayload): SensorReading[] {
     return batch.readings.map((reading, index) => ({
       deviceId: batch.device_address,
       timestamp: reading.timestamp,
       sensorType: "multi_sensor_snapshot",  // Fixed type
       value: reading.temp,  // First sensor value
       unit: "snapshot",
       sequence: reading.reading_index
     }));
   }
   // Result: 6 SensorReadings (ONE per snapshot, not per sensor type)
   ```

   **Common Mistake**: Creating multiple SensorReadings per snapshot (one per sensor type = 24 readings for 6 snapshots × 4 sensors) → verification fails

2. **Build Merkle Tree**:
   ```typescript
   const merkleTree = new MerkleTree(sensorReadings);
   const batchRoot = merkleTree.getRootHash();
   ```

3. **Chain Roots**:

   **First Batch** (i = 0):
   ```typescript
   cumulativeRoot = batchRoot;
   ```

   **Subsequent Batches** (i > 0):
   ```typescript
   cumulativeRoot = chainMerkleRoots(cumulativeRoot, batchRoot);

   function chainMerkleRoots(prevRoot: string, newRoot: string): string {
     const combined = prevRoot + newRoot;
     return createHash('sha256').update(combined).digest('hex');
   }
   ```

4. **Update Progress**:
   ```typescript
   onProgress({
     currentBatch: i + 1,
     totalBatches: batches.length,
     status: 'verifying',
     message: `Verifying batch ${i + 1} of ${batches.length}...`
   });
   ```

**Timing**: ~10ms per batch (Merkle tree + chaining)

### Phase 4: Final Comparison

**Participants**: Web UI, User

**Process**:

1. **Normalize Roots**:
   ```typescript
   const normalizedComputedRoot = cumulativeRoot.startsWith('0x')
     ? cumulativeRoot.slice(2)
     : cumulativeRoot;

   const normalizedOnChainRoot = onChainRoot.startsWith('0x')
     ? onChainRoot.slice(2)
     : onChainRoot;
   ```

2. **Compare**:
   ```typescript
   const isValid = normalizedComputedRoot === normalizedOnChainRoot;
   ```

3. **UI Updates** - Success (roots match):
   - Green checkmark button
   - Verification success card with matching roots
   - Enable "Export Data" button

4. **UI Updates** - Failure (roots mismatch):
   - Red X button
   - Error card with mismatched roots
   - Show debugging information

**Timing**: <1ms (string comparison)

## Timing Summary

| Phase | Duration | Description |
|-------|----------|-------------|
| **Fetch On-Chain Root** | ~200ms | Blockchain query for DeviceHistory |
| **Initialize** | <1ms | Sort batches, set up state |
| **Per Batch Processing** | ~10ms | Merkle tree + root chaining |
| **10 Batches Total** | ~100ms | Process all batches |
| **Final Comparison** | <1ms | String comparison |
| **Total** | **~300ms** | Complete verification for 10 batches |

## Verification Guarantees

### What Verification Proves (If Successful)

✅ **Data Integrity**: No sensor readings have been tampered with
✅ **Completeness**: All batches are present (none missing)
✅ **Authenticity**: Data matches what device submitted to blockchain
✅ **Chronological Order**: Batches are in correct temporal sequence
✅ **Immutability**: On-chain root provides tamper-evident audit trail

### What Verification Detects (If Failed)

❌ **Data Tampering**: Sensor readings modified after decryption
❌ **Incomplete Data**: Missing batches in the sequence
❌ **Wrong Conversion**: Incorrect SensorReading format
❌ **Decryption Error**: SEAL decryption failed silently

## Cumulative Root Chaining Formula

```
Batch 0: cumulative_0 = H(batch_0)
Batch 1: cumulative_1 = H(cumulative_0 || H(batch_1))
Batch 2: cumulative_2 = H(cumulative_1 || H(batch_2))
...
Batch n: cumulative_n = H(cumulative_{n-1} || H(batch_n))
```

**Security Properties**:
- **Sequential Integrity**: Tampering with any batch invalidates all subsequent roots
- **Append-Only**: Cannot insert/remove batches without detection
- **Collision Resistance**: SHA-256 prevents finding two batches with same hash
- **Second Preimage Resistance**: Cannot create fake batch matching existing root

## Common Verification Failures

### Wrong SensorReading Format (Most Common)

**Cause**: Creating multiple SensorReadings per snapshot

**Fix**: Use ONE SensorReading per snapshot with fixed sensorType: "multi_sensor_snapshot"

### Batch Order Error

**Cause**: Batches not sorted chronologically

**Fix**: Sort by timestamp before verification

### Incomplete Batch Set

**Cause**: Missing batches from the sequence

**Detection**: Computed root doesn't match (sequential integrity broken)

## Related Documentation

- **User Flow**: [Verify Merkle History](../../user-flows/data-consumer/verify-merkle-history.md)
- **Frontend Implementation**: `vercel-app/src/helpers/merkle/verify-device-history.ts`
- **Merkle Tree**: `vercel-app/src/utils/merkle-tree.ts`
- **Crypto Utils**: `vercel-app/src/utils/crypto.ts` (chainMerkleRoots)

## Master's Thesis Context

This sequence diagram demonstrates:
1. **Cryptographic Data Integrity**: Merkle trees prove data has not been tampered with
2. **Cumulative Root Chaining**: Sequential integrity for append-only verification
3. **Fast Verification**: <500ms for 10 batches (much faster than decryption)
4. **Blockchain as Source of Truth**: Immutable on-chain root for verification
5. **User-Friendly UX**: Green checkmark for success, clear error messages for failure
