# Vercel App Update Plan - Cumulative Merkle Root & Data Display

## Current State
- ✅ Device listing and metadata display working
- ✅ Access control UI (grant/revoke) working
- ✅ Sui wallet integration working
- ❌ **No real sensor data display** (only mock charts)
- ❌ **No Merkle tree verification**
- ❌ **No SEAL decryption**
- ❌ **No batch data fetching from DeviceHistory**

---

## Required Changes

### 1. **Add Helper Functions** (New files in `src/helpers/sui/`)

#### `get-device-batches.ts`
**Purpose**: Fetch all batch timestamps and encrypted data from DeviceHistory

```typescript
// Fetch all batch timestamps from dynamic fields
async function getDeviceBatchTimestamps(
  client: SuiClient,
  deviceHistoryId: string
): Promise<number[]>

// Fetch encrypted batch data for a specific timestamp
async function getBatchData(
  client: SuiClient,
  deviceHistoryId: string,
  timestamp: number
): Promise<Uint8Array>

// Fetch current cumulative Merkle root
async function getCurrentMerkleRoot(
  client: SuiClient,
  deviceHistoryId: string
): Promise<string>
```

#### `decrypt-batch.ts`
**Purpose**: Decrypt SEAL-encrypted batch data

```typescript
// Decrypt a batch using SEAL with admin wallet
async function decryptBatch(
  client: SuiClient,
  encryptedData: Uint8Array,
  keyId: string,
  adminKeypair: Ed25519Keypair
): Promise<BatchPayload>

// Types
interface BatchPayload {
  batch_timestamp: number;
  reading_count: number;
  readings: SensorReading[];
  device_address: string;
}
```

#### `verify-device-history.ts`
**Purpose**: Verify cumulative Merkle root chain

```typescript
// Verify entire device history
async function verifyDeviceHistory(
  client: SuiClient,
  deviceHistoryId: string,
  deviceAddress: string,
  batches: DecryptedBatch[]
): Promise<VerificationResult>

// Result type
interface VerificationResult {
  isValid: boolean;
  computedRoot: string;
  onChainRoot: string;
  batchCount: number;
  error?: string;
}
```

#### `derive-device-history.ts`
**Purpose**: Compute DeviceHistory ID from device address

```typescript
// Compute derived DeviceHistory object ID
function deriveDeviceHistoryId(
  registryId: string,
  deviceAddress: string
): string
```

---

### 2. **Update Device Detail Page** (`src/app/devices/[id]/page.tsx`)

**Current**: Shows mock time-series charts

**Changes**:
1. Add "Data History" tab alongside sensor tabs
2. Fetch real batch data from DeviceHistory
3. Display batches in a timeline/list view
4. Show decrypted sensor readings for each batch
5. Add "Verify History" button to run verification
6. Display Merkle root verification status

**New UI Components Needed**:
```
<BatchTimeline>           // List of batches with timestamps
  <BatchCard>             // Individual batch display
    <SensorReadings>      // 6 readings in the batch
    <VerificationBadge>   // Shows if batch is in verified chain
  </BatchCard>
</BatchTimeline>

<VerifyHistoryButton>     // Triggers full chain verification
<VerificationStatus>      // Shows result (✅ or ❌)
```

---

### 3. **Update Device Metadata Display**

**File**: `src/helpers/sui/get-device-metadata.ts`

**Add**:
- Fetch DeviceHistory ID
- Fetch current cumulative Merkle root
- Fetch batch count

**Updated Interface**:
```typescript
interface DeviceMetadata {
  name: string;
  sensors: string[];
  owner: string;
  lastIndex: number;
  allowedUsers: string[];
  deviceHistoryId: string;        // NEW
  currentMerkleRoot: string;      // NEW
  batchCount: number;             // NEW
}
```

---

### 4. **Add Batch Data Display Component**

**File**: `src/components/batch-data-display.tsx`

**Features**:
- Shows all batches in chronological order
- Decrypt button for each batch (requires wallet signature)
- Display sensor readings in a table
- Show batch metadata (timestamp, reading count)
- Loading states for decryption

---

### 5. **Add History Verification Component**

**File**: `src/components/history-verification.tsx`

**Features**:
- "Verify Full History" button
- Progress indicator (processing batch X/Y)
- Shows computed vs on-chain Merkle root
- Success/failure UI with explanation
- Option to verify specific batch range

---

### 6. **Copy TypeScript Utilities**

**From**: `typescript-integrations/src/utils/`
**To**: `vercel-app/src/utils/`

**Files to copy**:
1. `crypto.ts` - For Merkle root chaining
2. `merkle-tree.ts` - For building Merkle trees
3. `seal-encryption.ts` - For SEAL decryption (already exists but unused)

**Or**: Install `typescript-integrations` as a local dependency

---

### 7. **Update Environment Variables**

**File**: `vercel-app/.env.local`

**Add**:
```bash
NEXT_PUBLIC_SEAL_SERVER_1=0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75
NEXT_PUBLIC_SEAL_SERVER_2=0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8
```

---

### 8. **Add Real-Time Charts**

**Update**: `src/app/devices/[id]/page.tsx`

**Replace mock data with**:
- Fetch all batches
- Decrypt batches (if user has access)
- Extract sensor readings
- Plot actual time-series data in charts

---

## Implementation Priority

### Phase 1: Basic Data Display ⭐
1. `derive-device-history.ts` helper
2. `get-device-batches.ts` helper
3. Add "Batch History" tab to device detail page
4. Display batch timestamps and metadata (no decryption yet)

### Phase 2: SEAL Decryption ⭐⭐
1. `decrypt-batch.ts` helper
2. Batch data decryption UI
3. Display decrypted sensor readings

### Phase 3: Verification ⭐⭐⭐
1. Copy Merkle tree utilities
2. `verify-device-history.ts` helper
3. History verification UI component
4. Show verification status

### Phase 4: Real Charts 🎨
1. Replace mock data with real decrypted data
2. Update time-series charts
3. Add date range filtering

---

## Key Files to Modify

| File | Action | Purpose |
|------|--------|---------|
| `src/helpers/sui/get-device-batches.ts` | CREATE | Fetch batch data |
| `src/helpers/sui/decrypt-batch.ts` | CREATE | SEAL decryption |
| `src/helpers/sui/verify-device-history.ts` | CREATE | Merkle verification |
| `src/helpers/sui/derive-device-history.ts` | CREATE | Compute DeviceHistory ID |
| `src/helpers/sui/get-device-metadata.ts` | UPDATE | Add DeviceHistory info |
| `src/app/devices/[id]/page.tsx` | UPDATE | Add batch history tab |
| `src/components/batch-data-display.tsx` | CREATE | Batch timeline UI |
| `src/components/history-verification.tsx` | CREATE | Verification UI |
| `src/utils/crypto.ts` | COPY | Merkle utilities |
| `src/utils/merkle-tree.ts` | COPY | Merkle tree class |

---

## Dependencies to Add

```json
{
  "@mysten/seal": "^0.9.4",  // Already in typescript-integrations
  // No new dependencies needed - already have @mysten/sui
}
```

---

## Testing Checklist

- [ ] Can derive DeviceHistory ID from device address
- [ ] Can fetch all batch timestamps
- [ ] Can fetch encrypted batch data
- [ ] Can decrypt batch with admin wallet
- [ ] Can display decrypted sensor readings
- [ ] Can verify single batch Merkle root
- [ ] Can verify full cumulative Merkle chain
- [ ] Verification passes for valid data
- [ ] Verification fails for tampered data
- [ ] Charts display real sensor data
- [ ] UI shows loading states during decryption
- [ ] Error handling for access denied scenarios

---

## Summary

**What's Missing**: The frontend has NO integration with the new batch submission system. All the blockchain logic exists, but the UI doesn't know how to:
1. Find DeviceHistory objects
2. Fetch batch data
3. Decrypt SEAL data
4. Verify Merkle chains
5. Display real sensor readings

**What Works**: Device registration, access control, wallet integration

**Next Steps**: Start with Phase 1 (basic data display) and progressively add decryption and verification features.
