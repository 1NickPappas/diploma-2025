# Device - Submit Batch Data Flow

```mermaid
---
title: IoT Device - Submit Batch Data (6 Readings per Batch)
---

flowchart TD
  Start[Start: Device Active]
  CollectReading[Collect Sensor Snapshot]
  StoreReading[Store Reading in Buffer]
  CheckCount{6 Readings Collected?}
  WaitInterval[Wait 10 Seconds]

  CreateBatch[Create Batch Payload]
  BuildMerkle[Build Merkle Tree from 6 Readings]
  GetMerkleRoot[Get Merkle Root Hash]

  CreateKeyId[Create SEAL Key ID]
  EncryptBatch[Encrypt Batch with SEAL]

  GetDeviceHistory[Get DeviceHistory Object]
  CheckFirstBatch{First Batch?}
  UseRootDirectly[Set Cumulative Root = Batch Root]
  ChainRoots[Chain Roots: Hash prev_root + batch_root]

  BuildTransaction[Build Sui Transaction]
  CallSubmitData[Call registry::submit_device_data]
  UpdateMerkleRoot[Update DeviceHistory Merkle Root]
  IncrementBatchIndex[Increment Batch Index]
  StoreBatch[Store Encrypted Batch in Dynamic Field]

  BatchSubmitted[Batch Submitted Successfully]
  ClearBuffer[Clear Reading Buffer]
  End[End: Continue Monitoring]

  Error[Error: Submission Failed]
  Retry[Retry Submission]

  Start --> CollectReading
  CollectReading --> StoreReading
  StoreReading --> CheckCount
  CheckCount -- No --> WaitInterval
  WaitInterval --> CollectReading

  CheckCount -- Yes: 6 Readings --> CreateBatch
  CreateBatch --> BuildMerkle
  BuildMerkle --> GetMerkleRoot
  GetMerkleRoot --> CreateKeyId
  CreateKeyId --> EncryptBatch

  EncryptBatch --> GetDeviceHistory
  GetDeviceHistory --> CheckFirstBatch
  CheckFirstBatch -- Yes: Batch Index = 0 --> UseRootDirectly
  CheckFirstBatch -- No: Batch Index > 0 --> ChainRoots

  UseRootDirectly --> BuildTransaction
  ChainRoots --> BuildTransaction
  BuildTransaction --> CallSubmitData
  CallSubmitData --> UpdateMerkleRoot
  UpdateMerkleRoot --> IncrementBatchIndex
  IncrementBatchIndex --> StoreBatch

  StoreBatch --> BatchSubmitted
  BatchSubmitted --> ClearBuffer
  ClearBuffer --> End
  End --> Start

  CallSubmitData -.-> Error
  Error --> Retry
  Retry --> BuildTransaction

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:2px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:2px
  classDef deviceAction fill:#4ECDC4,stroke:#333,stroke-width:2px
  classDef merkleAction fill:#FFD93D,stroke:#333,stroke-width:2px
  classDef errorAction fill:#E74C3C,stroke:#333,stroke-width:2px

  class CallSubmitData,UpdateMerkleRoot,IncrementBatchIndex,StoreBatch onChainAction
  class CreateKeyId,EncryptBatch sealAction
  class CollectReading,StoreReading,CreateBatch,ClearBuffer deviceAction
  class BuildMerkle,GetMerkleRoot,UseRootDirectly,ChainRoots merkleAction
  class Error,Retry errorAction
```

## Flow Details

### Phase 1: Data Collection (60 seconds)
**Interval**: 10 seconds per reading
**Total Readings**: 6 readings per batch

Each sensor snapshot contains:
- `timestamp`: Unix timestamp in milliseconds
- `reading_index`: 0-5 (sequence number within batch)
- `temp`: Temperature in °C
- `oxyg`: Oxygen saturation in %
- `co2`: CO2 level in ppm
- `heart_rate`: Heart rate in bpm
- Additional sensors as configured

**Buffer Structure**:
```typescript
const readingBuffer: SensorSnapshot[] = [];

// Collect reading every 10 seconds
const snapshot = {
  timestamp: Date.now(),
  reading_index: readingBuffer.length,
  temp: readTemperatureSensor(),
  oxyg: readOxygenSensor(),
  co2: readCO2Sensor(),
  heart_rate: readHeartRateSensor(),
};

readingBuffer.push(snapshot);
```

### Phase 2: Batch Processing (< 1 second)
**Batch Payload Creation**:
```typescript
const batchPayload: BatchPayload = {
  device_address: deviceAddress,
  reading_count: 6,
  readings: readingBuffer, // 6 snapshots
};
```

**Merkle Tree Construction**:
```typescript
// Convert to SensorReading format (ONE per snapshot)
const sensorReadings: SensorReading[] = batchPayload.readings.map((reading, index) => ({
  deviceId: batchPayload.device_address,
  timestamp: reading.timestamp,
  sensorType: "multi_sensor_snapshot",
  value: reading.temp, // Use first sensor value
  unit: "snapshot",
  sequence: reading.reading_index,
}));

// Build Merkle tree
const merkleTree = new MerkleTree(sensorReadings);
const batchRoot = merkleTree.getRootHash();
```

### Phase 3: SEAL Encryption (< 1 second)
**Key ID Format**:
```typescript
const keyId =
  registryId.slice(2) +           // 64 hex chars
  deviceAddress.slice(2) +        // 64 hex chars
  timestamp.toString(16).padStart(16, '0'); // 16 hex chars
```

**SEAL Encryption**:
```typescript
const encryptedBatch = await sealClient.encrypt({
  data: JSON.stringify(batchPayload),
  keyId: keyId,
  policyId: devicePolicyId,
});
```

### Phase 4: Cumulative Root Calculation
**First Batch** (batch_index = 0):
```typescript
cumulativeRoot = batchRoot;
```

**Subsequent Batches** (batch_index > 0):
```typescript
cumulativeRoot = chainMerkleRoots(previousRoot, batchRoot);

// chainMerkleRoots implementation:
function chainMerkleRoots(prevRoot: string, newRoot: string): string {
  const combined = prevRoot + newRoot;
  return createHash('sha256').update(combined).digest('hex');
}
```

### Phase 5: Blockchain Submission (3-5 seconds)
**Move Call**: `registry::submit_device_data`

**Transaction Parameters**:
```move
public entry fun submit_device_data(
  registry: &mut Registry,
  device_address: address,
  encrypted_data: vector<u8>,
  timestamp: u64,
  cumulative_root: vector<u8>,
  ctx: &mut TxContext
)
```

**On-Chain Updates**:
1. Fetch `DeviceHistory` dynamic object field for device
2. Update `merkle_root` with cumulative root
3. Update `last_update_timestamp` with batch timestamp
4. Increment `batch_index` by 1
5. Store encrypted batch in dynamic field with key = timestamp

**Storage Structure**:
```
Registry Object
  └─ Dynamic Field: "device_history_{device_address}"
       └─ DeviceHistory Object
            ├─ merkle_root: vector<u8>
            ├─ last_update_timestamp: u64
            ├─ batch_index: u64
            └─ Dynamic Fields (batches):
                 ├─ timestamp_1: EncryptedBatch
                 ├─ timestamp_2: EncryptedBatch
                 └─ timestamp_3: EncryptedBatch
```

## Timing Summary

| Phase | Duration | Action |
|-------|----------|--------|
| Collection | 60 seconds | Collect 6 readings (10s intervals) |
| Processing | < 1 second | Create batch + Merkle tree |
| Encryption | < 1 second | SEAL encrypt batch payload |
| Blockchain | 3-5 seconds | Submit transaction + confirmation |
| **Total** | **~65 seconds** | Complete batch cycle |

## Error Handling

**Network Errors**:
- Retry submission up to 3 times
- Use exponential backoff (1s, 2s, 4s)
- Store batch locally if all retries fail

**Encryption Errors**:
- Verify SEAL server availability
- Check policy permissions
- Log error and skip batch

**Blockchain Errors**:
- Check gas balance
- Verify device registration
- Validate transaction parameters

## Security Considerations

1. **Data Privacy**: All sensor data encrypted with SEAL before transmission
2. **Integrity**: Merkle root proves data has not been tampered with
3. **Authentication**: Only device owner can submit data (Move object ownership)
4. **Threshold Encryption**: 2-of-3 SEAL servers required for decryption
5. **Immutability**: Blockchain storage provides tamper-evident audit trail

## Next Steps

After submission:
- Data consumers can decrypt batches using SEAL with wallet signature
- Merkle verification confirms data integrity against on-chain root
- Historical data retrieval via DeviceHistory dynamic fields
