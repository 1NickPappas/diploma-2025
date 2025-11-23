# Data Consumer - Verify Merkle History Flow

```mermaid
---
title: Data Consumer - Verify Merkle History (Cumulative Root Chaining)
---

flowchart TD
  Start[Start: Data Decrypted]
  CheckDecrypted{Data Decrypted?}
  ClickVerify[Click Verify History Button]

  FetchOnChainRoot[Fetch On-Chain Merkle Root]
  GetDeviceHistory[Get DeviceHistory Object]
  ReadMerkleRoot[Read merkle_root Field]

  InitializeVerification[Initialize Verification Process]
  SetCumulativeRoot[Set Cumulative Root = empty]
  SortBatches[Sort Batches Chronologically]

  LoopBatches[For Each Batch i]
  ConvertReadings[Convert Batch to SensorReadings]
  CreateOnePerSnapshot[ONE SensorReading per Snapshot]

  BuildMerkleTree[Build Merkle Tree from 6 Readings]
  GetBatchRoot[Get Batch Root Hash]

  CheckFirstBatch{Batch Index = 0?}
  UseRootDirectly[Cumulative Root = Batch Root]
  ChainRoots[Hash Cumulative Root + Batch Root]
  UpdateCumulativeRoot[Update Cumulative Root]

  UpdateProgress[Update Progress: Batch i of N]
  AllBatchesProcessed{All Batches Processed?}

  CompareRoots[Compare Computed vs On-Chain Root]
  NormalizeRoots[Remove 0x Prefixes]
  RootsMatch{Roots Match?}

  VerificationSuccess[Verification Success]
  DisplayGreenCheck[Display Green Checkmark]
  ShowVerificationCard[Show Verification Results Card]
  EnableExport[Enable Data Export]

  VerificationFailed[Verification Failed]
  DisplayRedX[Display Red X]
  ShowErrorDetails[Show Error Details]
  LogMismatch[Log Root Mismatch]

  End[End]

  Start --> CheckDecrypted
  CheckDecrypted -- No --> End
  CheckDecrypted -- Yes --> ClickVerify

  ClickVerify --> FetchOnChainRoot
  FetchOnChainRoot --> GetDeviceHistory
  GetDeviceHistory --> ReadMerkleRoot

  ReadMerkleRoot --> InitializeVerification
  InitializeVerification --> SetCumulativeRoot
  SetCumulativeRoot --> SortBatches

  SortBatches --> LoopBatches
  LoopBatches --> ConvertReadings
  ConvertReadings --> CreateOnePerSnapshot

  CreateOnePerSnapshot --> BuildMerkleTree
  BuildMerkleTree --> GetBatchRoot
  GetBatchRoot --> CheckFirstBatch

  CheckFirstBatch -- Yes --> UseRootDirectly
  CheckFirstBatch -- No --> ChainRoots

  UseRootDirectly --> UpdateCumulativeRoot
  ChainRoots --> UpdateCumulativeRoot

  UpdateCumulativeRoot --> UpdateProgress
  UpdateProgress --> AllBatchesProcessed

  AllBatchesProcessed -- No --> LoopBatches
  AllBatchesProcessed -- Yes --> CompareRoots

  CompareRoots --> NormalizeRoots
  NormalizeRoots --> RootsMatch

  RootsMatch -- Yes --> VerificationSuccess
  VerificationSuccess --> DisplayGreenCheck
  DisplayGreenCheck --> ShowVerificationCard
  ShowVerificationCard --> EnableExport
  EnableExport --> End

  RootsMatch -- No --> VerificationFailed
  VerificationFailed --> DisplayRedX
  DisplayRedX --> ShowErrorDetails
  ShowErrorDetails --> LogMismatch
  LogMismatch --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:2px
  classDef merkleAction fill:#FFD93D,stroke:#333,stroke-width:2px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:2px
  classDef successAction fill:#2ECC71,stroke:#333,stroke-width:2px
  classDef errorAction fill:#E74C3C,stroke:#333,stroke-width:2px

  class FetchOnChainRoot,GetDeviceHistory,ReadMerkleRoot onChainAction
  class ConvertReadings,BuildMerkleTree,GetBatchRoot,ChainRoots,CompareRoots merkleAction
  class ClickVerify,UpdateProgress,ShowVerificationCard uiAction
  class VerificationSuccess,DisplayGreenCheck,EnableExport successAction
  class VerificationFailed,DisplayRedX,ShowErrorDetails,LogMismatch errorAction
```

## Flow Details

### Phase 1: Fetch On-Chain Merkle Root
**Helper**: `vercel-app/src/helpers/sui/get-device-metadata.ts`

**Step 1: Get DeviceHistory Object**
```typescript
import { deriveDeviceHistoryId } from '@/helpers/sui/derive-device-history';

const deviceHistoryId = deriveDeviceHistoryId(REGISTRY_ID, deviceAddress);

const deviceHistory = await client.getObject({
  id: deviceHistoryId,
  options: { showContent: true },
});
```

**Step 2: Extract Merkle Root**
```typescript
const fields = deviceHistory.data?.content?.fields;
const merkleRoot = fields?.merkle_root; // Vector<u8>

// Convert to hex string
const onChainRoot = Buffer.from(merkleRoot).toString('hex');
```

### Phase 2: Initialize Verification
**UI Component**: `vercel-app/src/app/devices/[id]/page.tsx`

**State Management**:
```typescript
const [isVerifying, setIsVerifying] = useState(false);
const [verificationProgress, setVerificationProgress] = useState<VerificationProgress | null>(null);
const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);

const handleVerifyHistory = async () => {
  setIsVerifying(true);

  const result = await verifyDeviceHistory(
    decryptedBatches,
    currentMerkleRoot,
    (progress) => setVerificationProgress(progress)
  );

  setVerificationResult(result);
  setIsVerified(result.isValid);
  setIsVerifying(false);
};
```

**Progress Callback**:
```typescript
export interface VerificationProgress {
  currentBatch: number;
  totalBatches: number;
  status: 'verifying' | 'success' | 'failed';
  message: string;
}

// Example progress updates:
// { currentBatch: 1, totalBatches: 10, status: 'verifying', message: 'Verifying batch 1 of 10...' }
// { currentBatch: 10, totalBatches: 10, status: 'success', message: 'Verification successful...' }
```

### Phase 3: Batch Processing Loop
**Helper**: `vercel-app/src/helpers/merkle/verify-device-history.ts`

#### Step 1: Sort Batches Chronologically
```typescript
const sortedBatches = [...batches].sort((a, b) =>
  a.readings[0].timestamp - b.readings[0].timestamp
);
```

#### Step 2: Convert Batch to SensorReadings
**CRITICAL**: Create ONE SensorReading per snapshot (not per sensor type)

```typescript
function convertToSensorReadings(batch: BatchPayload): SensorReading[] {
  const readings: SensorReading[] = [];

  batch.readings.forEach((reading, index) => {
    // Get first sensor value (excluding timestamp and reading_index)
    const sensorEntries = Object.entries(reading).filter(
      ([key]) => key !== 'timestamp' && key !== 'reading_index'
    );

    const firstSensorValue = sensorEntries.length > 0 && typeof sensorEntries[0][1] === 'number'
      ? sensorEntries[0][1]
      : 0;

    // Create ONE reading per snapshot (matching device submitter format)
    readings.push({
      deviceId: batch.device_address,
      timestamp: reading.timestamp,
      sensorType: "multi_sensor_snapshot",  // Fixed type used by device submitter
      value: firstSensorValue,               // First sensor's value
      unit: "snapshot",
      sequence: reading.reading_index,
    });
  });

  return readings; // Returns 6 readings (one per snapshot)
}
```

**Why ONE per Snapshot?**:
- Device submitter creates ONE SensorReading per snapshot (not per sensor type)
- Using `sensorType: "multi_sensor_snapshot"` as fixed identifier
- Takes first sensor value as the primary value
- If we create multiple readings per snapshot → Merkle tree will be different → verification fails

**Common Mistake** (creates 24 readings for 6 snapshots × 4 sensors):
```typescript
// WRONG: Creates one reading per sensor type
sensorEntries.forEach(([sensorType, value]) => {
  readings.push({
    sensorType,  // Different type per sensor (temp, oxyg, co2, heart_rate)
    value,
    ...
  });
});
// This creates 24 SensorReadings → WRONG Merkle tree
```

#### Step 3: Build Merkle Tree
```typescript
import { MerkleTree } from '@/utils/merkle-tree';

const sensorReadings = convertToSensorReadings(batch); // 6 readings
const merkleTree = new MerkleTree(sensorReadings);
const batchRoot = merkleTree.getRootHash();
```

**Merkle Tree Construction**:
```
         Root
        /    \
      H12    H34
     /  \   /  \
    H1  H2 H3  H4
    |   |  |   |
   R0  R1 R2  R3

(6 readings → promote last two to fill tree)
```

#### Step 4: Chain Roots
**First Batch** (i = 0):
```typescript
if (i === 0) {
  cumulativeRoot = batchRoot;
}
```

**Subsequent Batches** (i > 0):
```typescript
else {
  cumulativeRoot = chainMerkleRoots(cumulativeRoot, batchRoot);
}
```

**chainMerkleRoots Implementation**:
```typescript
import { createHash } from 'crypto';

export function chainMerkleRoots(prevRoot: string, newRoot: string): string {
  const combined = prevRoot + newRoot;
  return createHash('sha256').update(combined).digest('hex');
}
```

**Example**:
```
Batch 0: root0 = "abc123..."
Batch 1: root1 = "def456..."
         cumulative1 = SHA256("abc123..." + "def456...") = "789xyz..."
Batch 2: root2 = "ghijkl..."
         cumulative2 = SHA256("789xyz..." + "ghijkl...") = "mnopqr..."
```

### Phase 4: Root Comparison
**Normalization**:
```typescript
// Remove '0x' prefix if present for comparison
const normalizedComputedRoot = cumulativeRoot.startsWith('0x')
  ? cumulativeRoot.slice(2)
  : cumulativeRoot;

const normalizedOnChainRoot = onChainRoot.startsWith('0x')
  ? onChainRoot.slice(2)
  : onChainRoot;

const isValid = normalizedComputedRoot === normalizedOnChainRoot;
```

**Verification Result**:
```typescript
export interface VerificationResult {
  isValid: boolean;
  computedRoot: string;
  onChainRoot: string;
  batchCount: number;
  failedAtBatch?: number;
  error?: string;
}

// Success example:
{
  isValid: true,
  computedRoot: "82dcd57e7e2d49db4db827e7a8cf8f49b9da77eaeae9523203305f2b39f6bbaa",
  onChainRoot: "82dcd57e7e2d49db4db827e7a8cf8f49b9da77eaeae9523203305f2b39f6bbaa",
  batchCount: 10,
}

// Failure example:
{
  isValid: false,
  computedRoot: "d006514868f4bb93f6a3a3271d81702cbff2dd01a2fa4e135cf35bb6dd3303c6",
  onChainRoot: "82dcd57e7e2d49db4db827e7a8cf8f49b9da77eaeae9523203305f2b39f6bbaa",
  batchCount: 10,
  error: "Computed root does not match on-chain root",
}
```

### Phase 5: UI Updates

#### Success State
**UI Component**: Green checkmark button
```typescript
<Button
  onClick={handleVerifyHistory}
  disabled={isVerified}
  className={isVerified ? "bg-green-600" : ""}
>
  {isVerified ? (
    <>
      <ShieldCheck className="mr-2" />
      Verified
    </>
  ) : (
    <>
      <Shield className="mr-2" />
      Verify History
    </>
  )}
</Button>
```

**Verification Results Card**:
```typescript
{verificationResult && (
  <Card>
    <CardHeader>
      <CardTitle>
        {verificationResult.isValid ? (
          <><CheckCircle2 className="text-green-600" /> Verification Successful</>
        ) : (
          <><XCircle className="text-red-600" /> Verification Failed</>
        )}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div>
        <strong>Batches Verified:</strong> {verificationResult.batchCount}
      </div>
      <div>
        <strong>Computed Root (Local):</strong>
        <code>{verificationResult.computedRoot}</code>
      </div>
      <div>
        <strong>On-Chain Root (Blockchain):</strong>
        <code>{verificationResult.onChainRoot}</code>
      </div>
      {verificationResult.isValid ? (
        <Alert variant="success">
          All data matches the blockchain record. Data integrity verified.
        </Alert>
      ) : (
        <Alert variant="destructive">
          Data does not match blockchain record. {verificationResult.error}
        </Alert>
      )}
    </CardContent>
  </Card>
)}
```

#### Progress Indicator
```typescript
{isVerifying && verificationProgress && (
  <div>
    <Progress value={(verificationProgress.currentBatch / verificationProgress.totalBatches) * 100} />
    <p>{verificationProgress.message}</p>
  </div>
)}
```

## Verification Guarantees

### What Verification Proves

**If Verification Succeeds**:
1. ✅ **Data Integrity**: No sensor readings have been tampered with
2. ✅ **Completeness**: All batches are present (none missing)
3. ✅ **Authenticity**: Data matches what device submitted to blockchain
4. ✅ **Chronological Order**: Batches are in correct temporal sequence
5. ✅ **Immutability**: On-chain root provides tamper-evident audit trail

**If Verification Fails**:
1. ❌ **Data Tampering**: Sensor readings may have been modified
2. ❌ **Incomplete Data**: Batches may be missing from the sequence
3. ❌ **Wrong Device**: Data may be from a different device
4. ❌ **Decryption Error**: SEAL decryption may have failed silently

### Security Model

**Merkle Tree Properties**:
- **Second Preimage Resistance**: Cannot create fake data with same hash
- **Collision Resistance**: Cannot find two different data sets with same root
- **Efficient Verification**: O(log n) proof size for n readings

**Cumulative Root Chaining**:
- **Sequential Integrity**: Each batch depends on all previous batches
- **Tamper Detection**: Changing any batch invalidates all subsequent roots
- **Append-Only**: Cannot insert/remove batches without detection

**Blockchain Storage**:
- **Immutable**: Once stored, Merkle root cannot be changed
- **Transparent**: Anyone can verify the on-chain root
- **Timestamped**: Each batch has verifiable submission time

## Error Scenarios

### Verification Failure Causes

1. **Wrong Conversion Format** (most common):
   - Created multiple SensorReadings per snapshot
   - Used different sensorType than device submitter
   - Solution: Use ONE reading per snapshot with "multi_sensor_snapshot"

2. **Batch Order Error**:
   - Batches not sorted chronologically
   - Solution: Sort by timestamp before verification

3. **Data Tampering**:
   - Decrypted data modified before verification
   - Solution: Verify immediately after decryption

4. **Incomplete Batch Set**:
   - Missing batches in the sequence
   - Solution: Fetch all batches from blockchain

5. **On-Chain Root Fetch Error**:
   - Wrong DeviceHistory object
   - Solution: Use deriveDeviceHistoryId for correct ID

### Debugging Verification Failures

**Step 1: Check Batch Count**
```typescript
console.log('Batches to verify:', batches.length);
console.log('On-chain batch index:', deviceHistory.batch_index);
// Should match
```

**Step 2: Check SensorReading Count**
```typescript
const readings = convertToSensorReadings(batches[0]);
console.log('Readings per batch:', readings.length);
// Should be 6 (one per snapshot)
```

**Step 3: Check First Batch Root**
```typescript
const merkleTree = new MerkleTree(readings);
const firstRoot = merkleTree.getRootHash();
console.log('First batch root:', firstRoot);
```

**Step 4: Check Cumulative Chain**
```typescript
let cumulative = firstRoot;
for (let i = 1; i < batches.length; i++) {
  const batchRoot = getBatchRoot(batches[i]);
  cumulative = chainMerkleRoots(cumulative, batchRoot);
  console.log(`After batch ${i}: ${cumulative}`);
}
```

## Performance Considerations

**Verification Timing**:
- **Per Batch**: ~10ms (Merkle tree + chaining)
- **10 Batches**: ~100ms total
- **Fast**: Much faster than decryption

**Memory Usage**:
- Merkle tree for 6 readings: ~1KB
- 10 batches: ~10KB total
- Minimal impact

**Best Practice**:
- Verify immediately after decryption
- Show progress for many batches (>50)
- Cache verification result in state

## Next Steps

After successful verification:
- **Export Data**: Download verified sensor readings
- **Generate Report**: Create PDF with verification proof
- **Share Results**: Share verified data with healthcare providers
- **Audit Trail**: Log verification success for compliance

## Related Flows

- **[Decrypt Batch Data](./decrypt-batch-data.md)** - Must decrypt before verifying
- **[Submit Batch Data](../device/submit-batch-data.md)** - How Merkle roots are created
- **[Manage Access](../iot-provider/manage-access.md)** - Access control for decryption
