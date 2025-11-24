# Device Batch Submission Sequence Diagram

This sequence diagram shows the complete flow of how an IoT device collects sensor data, builds a Merkle tree, encrypts the batch with SEAL, and submits it to the Sui blockchain with cumulative root chaining.

## Sequence Diagram

```mermaid
sequenceDiagram
    box Device
    participant Sensors as Sensor Hardware
    participant Device as Device Processor
    participant Buffer as Reading Buffer
    end
    participant Merkle as Merkle Tree Utility
    participant SEAL as SEAL
    participant Sui as Sui Blockchain

    Note over Sensors,Buffer: Phase 1: Data Collection (60 seconds)

    loop Every 10 seconds × 6
        Device->>Sensors: collectSnapshot()
        activate Sensors
        Sensors-->>Device: {temp, oxyg, co2, heart_rate, timestamp}
        deactivate Sensors
        Device->>Buffer: push(snapshot)
        Note right of Buffer: Reading count: N/6
    end

    Note over Buffer: Buffer full: 6 readings collected

    Note over Device,Merkle: Phase 2: Batch Processing & Merkle Tree (<1 second)

    Device->>Device: createBatchPayload()
    activate Device
    Device->>Device: Convert to SensorReadings[] (ONE per snapshot)
    Note right of Device: 6 snapshots to 6 SensorReading objects with multi_sensor_snapshot type

    Device->>Merkle: new MerkleTree(sensorReadings[6])
    activate Merkle
    Merkle->>Merkle: Build tree bottom-up
    Note right of Merkle: SHA-256 with prefixes for second preimage attack prevention
    Merkle-->>Device: batchRootHash
    deactivate Merkle
    deactivate Device

    Note over Device,SEAL: Phase 3: SEAL Encryption (~1 second)

    Device->>Device: createKeyId()
    Note right of Device: Key ID format: registry_id + device_address + timestamp in hex

    Device->>SEAL: encrypt({data, keyId, policyId})
    activate SEAL
    SEAL->>SEAL: Distribute key shares (threshold: 2-of-3)
    Note right of SEAL: 3 key servers, any 2 can decrypt
    SEAL-->>Device: encryptedBatch
    deactivate SEAL

    Note over Device,Sui: Phase 4: Cumulative Root Calculation (<100ms)

    Device->>Sui: GET DeviceHistory.merkle_root
    activate Sui
    Sui-->>Device: previousRoot
    deactivate Sui

    alt First batch (batch_index == 0)
        Device->>Device: cumulativeRoot = batchRoot
        Note right of Device: No chaining for first batch
    else Subsequent batch (batch_index > 0)
        Device->>Device: cumulativeRoot = chainRoots(prevRoot, batchRoot)
        Note right of Device: SHA-256(prevRoot + batchRoot)
    end

    Note over Device,Sui: Phase 5: Blockchain Submission (3-5 seconds)

    Device->>Sui: tx.moveCall(registry::submit_device_data)
    Note right of Sui: Parameters: registry, device_history, timestamp, encrypted_data, cumulative_root
    activate Sui

    Sui->>Sui: Verify device ownership
    Sui->>Sui: UPDATE DeviceHistory.merkle_root
    Sui->>Sui: UPDATE DeviceHistory.last_update_timestamp
    Sui->>Sui: INCREMENT DeviceHistory.batch_index
    Sui->>Sui: ADD dynamic field {timestamp: encrypted_batch}
    Note right of Sui: Store encrypted batch, emit BatchSubmitted event

    Sui-->>Device: TransactionDigest
    deactivate Sui

    Note over Device,Buffer: Phase 6: Cleanup & Next Cycle

    Device->>Buffer: clear()
    Note right of Buffer: Reset for next batch

    Device->>Device: Sleep 10 seconds
    Note over Device: Start next collection cycle...

    Note over Sensors,Sui: Total time: ~65 seconds per batch
```

## Detailed Flow Description

### Phase 1: Data Collection (60 seconds)

**Participants**: Sensor Hardware, Device Processor, Reading Buffer

**Process**:
1. Device processor polls sensors every 10 seconds
2. Each snapshot captures all sensor values simultaneously:
   - `temp`: Temperature in °C
   - `oxyg`: Oxygen saturation in %
   - `co2`: CO2 level in ppm
   - `heart_rate`: Heart rate in bpm
   - Additional sensors as configured
3. Snapshots stored in buffer with `timestamp` and `reading_index`
4. After 6 readings (60 seconds), buffer is full and ready for processing

**Timing**: 60 seconds (10-second intervals × 6 readings)

### Phase 2: Batch Processing & Merkle Tree (<1 second)

**Participants**: Device Processor, Merkle Tree Utility

**Process**:
1. Device creates batch payload:
   ```json
   {
     "device_address": "0x...",
     "reading_count": 6,
     "readings": [/* 6 snapshots */]
   }
   ```

2. **Critical Conversion**: Transform batch to SensorReading format
   ```typescript
   // ONE SensorReading per snapshot (not per sensor type)
   const sensorReadings = readings.map((reading, index) => ({
     deviceId: device_address,
     timestamp: reading.timestamp,
     sensorType: "multi_sensor_snapshot",  // Fixed type
     value: reading.temp,  // First sensor value
     unit: "snapshot",
     sequence: reading.reading_index
   }));
   // Result: 6 SensorReading objects
   ```

3. Build Merkle tree from 6 readings:
   ```
          Root
         /    \
       H12    H34
      /  \   /  \
     H1  H2 H3  H4
     |   |  |   |
    R0  R1 R2  R3
   (R4, R5 promoted to fill tree)
   ```

4. Hash function uses prefixes to prevent second preimage attacks:
   - Leaf nodes: `SHA-256(0x00 || data)`
   - Internal nodes: `SHA-256(0x01 || left_hash || right_hash)`

**Timing**: <100ms

### Phase 3: SEAL Encryption (~1 second)

**Participants**: Device Processor, SEAL (2-of-3 Key Servers)

**Process**:
1. Create unique Key ID:
   ```typescript
   const keyId =
     REGISTRY_ID.slice(2) +        // 64 hex chars
     device_address.slice(2) +     // 64 hex chars
     timestamp.toString(16).padStart(16, '0');  // 16 hex chars
   ```

2. Encrypt batch payload using SEAL:
   ```typescript
   const encrypted = await sealClient.encrypt({
     data: JSON.stringify(batchPayload),
     keyId: keyId,
     policyId: devicePolicyId
   });
   ```

3. SEAL distributes key shares to 3 servers (threshold: 2-of-3)
   - Uses Boneh-Franklin Identity-Based Encryption (IBE)
   - BLS12-381 elliptic curve
   - Each server stores one key share
   - Any 2 servers can reconstruct decryption key

**Timing**: ~1 second

**Security**: Data encrypted before transmission, only authorized users can decrypt

### Phase 4: Cumulative Root Calculation (<100ms)

**Participants**: Device Processor, Sui Blockchain

**Process**:
1. Fetch previous cumulative root from blockchain
2. Apply chaining algorithm:

**First Batch** (batch_index == 0):
```typescript
cumulativeRoot = batchRoot;
```

**Subsequent Batches** (batch_index > 0):
```typescript
function chainMerkleRoots(prevRoot: string, newRoot: string): string {
  const combined = prevRoot + newRoot;
  return SHA256(combined);
}

cumulativeRoot = chainMerkleRoots(previousRoot, batchRoot);
```

**Example**:
```
Batch 0: cumulative_0 = "abc123..."
Batch 1: cumulative_1 = SHA256("abc123..." + "def456...") = "789xyz..."
Batch 2: cumulative_2 = SHA256("789xyz..." + "ghijkl...") = "mnopqr..."
```

**Security Properties**:
- **Sequential Integrity**: Tampering with any batch invalidates all subsequent roots
- **Append-Only**: Cannot insert/remove batches without detection
- **Collision Resistance**: SHA-256 prevents hash collisions

**Timing**: <100ms

### Phase 5: Blockchain Submission (3-5 seconds)

**Participants**: Device Processor, Sui Blockchain (Registry Module, DeviceHistory Object)

**Move Call**: `registry::submit_device_data`

**Function Signature**:
```move
public entry fun submit_device_data(
    registry: &mut Registry,
    device_history: &mut DeviceHistory,
    timestamp: u64,
    encrypted_data: vector<u8>,
    cumulative_root: vector<u8>,
    ctx: &mut TxContext
)
```

**On-Chain Operations**:
1. **Ownership Verification**:
   ```move
   let sender = tx_context::sender(ctx);
   let device_address = device_history.device_address;
   assert!(is_device_owner(registry, sender, device_address), ENotOwner);
   ```

2. **Merkle Root Update**:
   ```move
   device_history.merkle_root = cumulative_root;
   ```

3. **Timestamp Update**:
   ```move
   device_history.last_update_timestamp = timestamp;
   ```

4. **Batch Index Increment**:
   ```move
   device_history.batch_index = device_history.batch_index + 1;
   ```

5. **Encrypted Batch Storage**:
   ```move
   // Add dynamic field with timestamp as key
   df::add(&mut device_history.id, timestamp, EncryptedBatch {
       data: encrypted_data,
       size: vector::length(&encrypted_data)
   });
   ```

6. **Event Emission**:
   ```move
   event::emit(BatchSubmitted {
       device_address,
       batch_index: device_history.batch_index,
       timestamp,
       merkle_root: cumulative_root
   });
   ```

**Transaction Structure**:
```
Transaction {
  sender: device_owner_address,
  gas_budget: 20_000_000,
  commands: [
    MoveCall {
      package: PACKAGE_ID,
      module: "registry",
      function: "submit_device_data",
      arguments: [registry_id, device_history_id, timestamp, encrypted_data, cumulative_root]
    }
  ]
}
```

**Storage After Submission**:
```
DeviceHistory {
  id: 0xabc...,
  device_address: 0x123...,
  merkle_root: [cumulative_root_bytes],
  batch_index: N,
  last_update_timestamp: 1732406421000,
  dynamic_fields: {
    "whitelist": Whitelist {...},
    1732406421000: EncryptedBatch {data: [...], size: 512},
    1732406481000: EncryptedBatch {data: [...], size: 498},
    ...
  }
}
```

**Timing**: 3-5 seconds (network latency + consensus)

### Phase 6: Cleanup & Next Cycle

**Process**:
1. Clear reading buffer
2. Wait 10 seconds before next snapshot
3. Start new collection cycle

## Timing Summary

| Phase | Duration | Description |
|-------|----------|-------------|
| **Data Collection** | 60 seconds | Collect 6 readings at 10-second intervals |
| **Merkle Tree** | <100 ms | Build tree from 6 readings |
| **SEAL Encryption** | ~1 second | Encrypt batch with threshold encryption |
| **Root Calculation** | <100 ms | Chain with previous cumulative root |
| **Blockchain TX** | 3-5 seconds | Submit transaction + confirmation |
| **Total** | **~65 seconds** | Complete batch submission cycle |

## Error Scenarios

### Network Disconnection
**Detection**: Transaction submission timeout
**Recovery**:
1. Store batch locally in persistent storage
2. Retry with exponential backoff (1s, 2s, 4s, 8s)
3. Queue multiple batches if extended outage
4. Submit when network restored

### SEAL Encryption Failure
**Detection**: SEAL client timeout or error
**Recovery**:
1. Verify SEAL server availability
2. Check policy permissions
3. Retry encryption with different key servers
4. Log error and skip batch if all retries fail

### Blockchain Transaction Failure
**Detection**: Transaction execution error
**Recovery**:
1. Check gas balance
2. Verify device registration status
3. Validate transaction parameters
4. Retry with higher gas budget if needed

### Invalid Cumulative Root
**Detection**: Move assertion failure
**Recovery**:
1. Verify previous root matches on-chain value
2. Recalculate cumulative root
3. Check for concurrent submissions
4. Retry with correct root

## Security Considerations

1. **Data Privacy**: All sensor data encrypted before leaving device
2. **Integrity**: Merkle root proves data has not been tampered with
3. **Authentication**: Only device owner can submit data (Move object ownership)
4. **Threshold Encryption**: Requires 2-of-3 SEAL servers for decryption
5. **Immutability**: Blockchain storage provides tamper-evident audit trail
6. **Sequential Integrity**: Cumulative root chaining detects batch insertion/removal

## Related Documentation

- **User Flow**: [Submit Batch Data](../../user-flows/device/submit-batch-data.md)
- **Smart Contract**: `smart-contract/iot_data_management/sources/registry.move`
- **Device Implementation**: `typescript-integrations/src/device-data-submitter.ts`
- **Merkle Tree**: `typescript-integrations/src/utils/merkle-tree.ts`
- **SEAL Encryption**: `typescript-integrations/src/utils/seal-encryption.ts`

## Implementation Details

**DeviceProcessor Class**:
```typescript
class DeviceProcessor {
  private readingBuffer: SensorSnapshot[] = [];

  async collectAndSubmit() {
    // Phase 1: Collection
    for (let i = 0; i < 6; i++) {
      const snapshot = await this.collectSnapshot();
      this.readingBuffer.push(snapshot);
      await this.sleep(10000);
    }

    // Phase 2: Merkle Tree
    const batchPayload = this.createBatchPayload();
    const sensorReadings = this.convertToSensorReadings(batchPayload);
    const merkleTree = new MerkleTree(sensorReadings);
    const batchRoot = merkleTree.getRootHash();

    // Phase 3: SEAL Encryption
    const keyId = this.createKeyId(Date.now());
    const encrypted = await this.sealClient.encrypt({
      data: JSON.stringify(batchPayload),
      keyId,
      policyId: this.policyId
    });

    // Phase 4: Cumulative Root
    const previousRoot = await this.getPreviousRoot();
    const cumulativeRoot = this.batch_index === 0
      ? batchRoot
      : chainMerkleRoots(previousRoot, batchRoot);

    // Phase 5: Blockchain Submission
    const tx = this.buildSubmitTransaction(encrypted, cumulativeRoot);
    const result = await this.submitTransaction(tx);

    // Phase 6: Cleanup
    this.readingBuffer = [];
    this.batch_index++;
  }
}
```

## Master's Thesis Context

This sequence diagram demonstrates:
1. **Privacy-Preserving IoT**: SEAL encryption before data transmission
2. **Data Integrity**: Merkle trees with cumulative root chaining
3. **Blockchain Integration**: Immutable storage on Sui
4. **Practical Timing**: Real-world performance constraints (~65s per batch)
5. **Error Resilience**: Robust error handling for production deployment
