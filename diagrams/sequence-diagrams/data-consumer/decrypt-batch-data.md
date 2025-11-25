# SEAL Batch Decryption Sequence Diagram

This sequence diagram shows the complete SEAL threshold decryption process, including SessionKey creation, wallet signature, whitelist verification, and threshold decryption.

## Sequence Diagram

```mermaid
sequenceDiagram
    actor User as Data Consumer
    box Web Application
    participant UI as Web UI
    participant Wallet as Sui Wallet
    end
    participant SEAL as SEAL
    participant Sui as Sui Blockchain

    Note over User,Sui: Phase 1: Initialization & Navigation

    User->>UI: Navigate to device detail page
    activate UI
    UI->>Sui: fetchDeviceHistory(device_address)
    activate Sui
    Sui-->>UI: DeviceHistory metadata + encrypted batches
    deactivate Sui
    UI-->>User: Display batch list (locked, encrypted)
    deactivate UI

    Note over User,SEAL: Phase 2: SessionKey Creation (Critical UX)

    User->>UI: Click "Decrypt Data" button
    activate UI

    UI->>UI: Initialize SEAL client
    UI->>UI: SessionKey.create(address, packageId, ttl: 10min)
    UI->>UI: Generate personal message

    UI->>Wallet: signPersonalMessage(message)
    activate Wallet
    Wallet-->>User: Show signature popup
    Note over Wallet,User: Sign Personal Message for SessionKey (10 min TTL)

    alt User Approves
        User->>Wallet: Click "Approve"
        Wallet->>Wallet: Sign with private key
        Wallet-->>UI: signature
        UI->>UI: sessionKey.setSignature(signature)
    else User Rejects
        User->>Wallet: Click "Reject"
        Wallet-->>UI: Error: User rejected
        UI-->>User: Show cancellation message
        Note over UI: Flow ends
    end
    deactivate Wallet

    Note over UI,Sui: Phase 3: Batch Decryption Loop (parallel: up to 3 concurrent)

    loop For each batch
        UI->>Sui: getBatchData(history_id, timestamp)
        activate Sui
        Sui-->>UI: encryptedData
        deactivate Sui

        UI->>UI: createKeyId(registry + device + timestamp)
        UI->>UI: buildSealApproveTx(key_id, device_address)

        Note over UI,SEAL: Phase 4: SEAL Threshold Decryption & Policy Check

        UI->>SEAL: decrypt(encryptedData, sessionKey, txBytes)
        activate SEAL

        SEAL->>Sui: executeTransaction(seal_approve)
        activate Sui
        Sui->>Sui: Check whitelist: sender in allowed_users?
        alt User in whitelist
            Sui-->>SEAL: Approval: true
            SEAL->>SEAL: Decrypt key shares (2-of-3 threshold)
            Note over SEAL: Combine shares, reconstruct key
            SEAL->>SEAL: Decrypt batch with reconstructed key
            SEAL-->>UI: decryptedBytes
        else User not in whitelist
            Sui-->>SEAL: Approval: false
            SEAL-->>UI: Error: Access denied
            Note over UI: Show access denied error
        end
        deactivate Sui
        deactivate SEAL

        UI->>UI: JSON.parse(decryptedBytes)
        UI->>UI: Store BatchPayload in state
        UI-->>User: Update progress: Batch N decrypted
    end

    Note over UI,User: Phase 5: UI Update After All Batches

    UI->>UI: Process sensor data from all batches
    UI-->>User: Unlock sensor tabs
    UI-->>User: Display time-series charts
    UI-->>User: Enable "Verify History" button

    deactivate UI

    Note over User,Sui: Total time: ~25 seconds for 10 batches
```

## Detailed Flow Description

### Phase 1: Initialization & Navigation

**Participants**: User, Web UI, Sui Blockchain

**Process**:
1. User navigates to device detail page
2. UI fetches DeviceHistory object and batch metadata from blockchain
3. UI displays encrypted batch list with lock icons

**Timing**: ~500ms (blockchain queries)

### Phase 2: SessionKey Creation (Critical UX Moment)

**Participants**: User, Web UI, Sui Wallet

**Purpose**: Create temporary credential to avoid signing every batch decryption

**Process**:

1. **Initialize SEAL Client**:
   ```typescript
   const sealClient = new SealClient({
     suiClient: client,
     serverConfigs: SEAL_SERVER_CONFIGS,
     verifyKeyServers: false
   });
   ```

2. **Create SessionKey**:
   ```typescript
   const sessionKey = await SessionKey.create({
     address: currentAccount.address,
     packageId: PACKAGE_ID,
     ttlMin: 10  // 10-minute time-to-live
   });
   ```

3. **Request Wallet Signature**:
   ```typescript
   const message = sessionKey.getPersonalMessage();
   const { signature } = await signPersonalMessage({ message });
   sessionKey.setPersonalMessageSignature(signature);
   ```

**Wallet Popup**:
```
Sign Personal Message

Session Key Authorization
• Address: 0x1234...5678
• TTL: 10 minutes
• Package: 0xabcd...ef01

[Approve]  [Reject]
```

**Timing**: ~1-2 seconds + user decision time

**Security**:
- Single signature authorizes multiple decryptions
- 10-minute TTL limits potential misuse
- Bound to specific user address and package

### Phase 3: Batch Decryption Loop

**Participants**: Web UI, Sui Blockchain

**Process**: For each encrypted batch (parallel execution, up to 3 concurrent)

1. **Fetch Encrypted Batch**:
   ```typescript
   const batchData = await client.getDynamicFieldObject({
     parentId: deviceHistoryId,
     name: { type: "u64", value: timestamp.toString() }
   });
   ```

2. **Create SEAL Key ID**:
   ```typescript
   const keyId =
     REGISTRY_ID.slice(2) +
     deviceAddress.slice(2) +
     timestamp.toString(16).padStart(16, '0');
   ```

3. **Build seal_approve Transaction**:
   ```typescript
   const tx = new Transaction();
   tx.moveCall({
     target: `${PACKAGE_ID}::registry::seal_approve`,
     arguments: [
       tx.pure.vector("u8", Array.from(Buffer.from(keyId, 'hex'))),
       tx.pure.address(deviceAddress),
       tx.object(REGISTRY_ID)
     ]
   });
   const txBytes = await tx.build({ client, onlyTransactionKind: true });
   ```

**Timing**: ~200ms per batch (parallel execution)

### Phase 4: SEAL Threshold Decryption & Policy Check

**Participants**: SEAL, Sui Blockchain

**Purpose**: Decrypt encrypted batch using threshold encryption with whitelist verification

**Process**:

1. **SEAL Decrypt Request**:
   ```typescript
   const decryptedBytes = await sealClient.decrypt({
     data: encryptedData,
     sessionKey,
     txBytes  // seal_approve transaction
   });
   ```

2. **Policy Verification** (executed by SEAL servers):
   ```move
   public fun seal_approve(
       key_id: vector<u8>,
       device_address: address,
       registry: &Registry,
       ctx: &TxContext
   ): bool {
       let whitelist = get_whitelist(registry, device_address);
       let sender = tx_context::sender(ctx);
       vec_set::contains(&whitelist.allowed_users, &sender)
   }
   ```

3. **Threshold Decryption** (if approved):
   - SEAL servers (2-of-3) decrypt their key shares
   - Combine shares using Lagrange interpolation
   - Reconstruct encryption key
   - Decrypt batch data

**Access Scenarios**:
- **User in whitelist** → SEAL decrypts and returns data
- **User not in whitelist** → Error: Access denied

**Timing**: ~2-3 seconds per batch

### Phase 5: UI Update After All Batches

**Participants**: Web UI, User

**Process**:

1. **Parse Decrypted Data**:
   ```typescript
   const batchPayload = JSON.parse(
     new TextDecoder().decode(decryptedBytes)
   );
   ```

   **Decrypted Batch**:
   ```json
   {
     "device_address": "0x...",
     "reading_count": 6,
     "readings": [
       {
         "timestamp": 1732406421000,
         "reading_index": 0,
         "temp": 36.5,
         "oxyg": 98.0,
         "co2": 400.0,
         "heart_rate": 72.0
       }
     ]
   }
   ```

2. **Process Sensor Data**:
   ```typescript
   function processSensorData(batches, sensorName) {
     const data = [];
     batches.forEach(batch => {
       batch.readings.forEach(reading => {
         data.push({
           time: new Date(reading.timestamp).toLocaleTimeString(),
           value: reading[sensorName]
         });
       });
     });
     return data.sort((a, b) => a.timestamp - b.timestamp);
   }
   ```

3. **Unlock UI Components**:
   - Remove lock icons from sensor tabs
   - Display time-series charts with real data
   - Show current sensor values (latest batch)
   - Enable "Verify History" button

**Timing**: <100ms (UI rendering)

## Timing Summary

| Phase | Duration | Description |
|-------|----------|-------------|
| **Initialization** | ~500ms | Fetch DeviceHistory and batch metadata |
| **SessionKey Creation** | ~1-2s + user | SEAL client init + wallet signature |
| **Per Batch Decryption** | ~2-3s | SEAL threshold decryption with policy check |
| **10 Batches Total** | ~25s | Parallel decryption (3 concurrent) |
| **UI Update** | <100ms | Process data and render charts |
| **Total** | **~27s** | Complete decryption flow for 10 batches |

## Error Scenarios

### Access Denied (User Not in Whitelist)

**Detection**: `seal_approve` returns `false`

**UI Display**:
```
Access Denied

You do not have permission to decrypt this device's data.
Contact the device owner to request access.
```

**Recovery**: Device owner must grant access via manage-access flow

### User Rejects Signature

**Detection**: Wallet returns `Error: User rejected request`

**UI Display**: "Signature required to decrypt data"

**Recovery**: User can retry by clicking "Decrypt Data" again

### SEAL Service Unavailable

**Detection**: Timeout or insufficient servers (need 2-of-3)

**Error**: `Error: Insufficient key shares`

**UI Display**: "SEAL service temporarily unavailable, please try again"

**Recovery**: Retry with exponential backoff (1s, 2s, 4s)

## Security Considerations

1. **Access Control**: Blockchain-enforced whitelist (immutable, transparent)
2. **Threshold Encryption**: 2-of-3 servers prevent single point of failure
3. **SessionKey TTL**: 10-minute limit reduces misuse window
4. **Wallet Signature**: Proves user ownership of address
5. **No Plaintext Storage**: Decrypted data only in memory/localStorage
6. **Real-Time Policy**: Whitelist changes take effect immediately

## SEAL Architecture

**Threshold Encryption (2-of-3)**:
- **Total Key Servers**: 3
- **Required for Decryption**: 2
- **Fault Tolerance**: 1 server can be offline

**Advantages**:
- No single point of failure
- Enhanced security (compromise 1 server ≠ decrypt data)
- High availability (1 server down ≠ service unavailable)

**Identity-Based Encryption**:
- Boneh-Franklin IBE with BLS12-381 curve
- Key derived from unique ID: `registry + device + timestamp`
- No need for certificate infrastructure

## Related Documentation

- **User Flow**: [Decrypt Batch Data](../../user-flows/data-consumer/decrypt-batch-data.md)
- **Smart Contract**: `smart-contract/iot_data_management/sources/registry.move` (seal_approve)
- **Frontend Implementation**: `vercel-app/src/helpers/sui/decrypt-batch.ts`
- **SEAL Encryption**: `typescript-integrations/src/utils/seal-encryption.ts`

## Implementation Details

**decrypt-batch.ts**:
```typescript
export async function decryptBatch(
  client: SuiClient,
  encryptedData: Uint8Array,
  timestamp: number,
  deviceAddress: string,
  userAddress: string,
  signPersonalMessage: (args: { message: Uint8Array }) => Promise<{ signature: string }>
): Promise<BatchPayload> {
  // 1. Initialize SEAL client
  const sealClient = new SealClient({
    suiClient: client,
    serverConfigs: SEAL_SERVER_CONFIGS
  });

  // 2. Create SessionKey
  const sessionKey = await SessionKey.create({
    address: userAddress,
    packageId: PACKAGE_ID,
    ttlMin: 10,
    suiClient: client
  });

  // 3. Sign personal message
  const message = sessionKey.getPersonalMessage();
  const { signature } = await signPersonalMessage({ message });
  sessionKey.setPersonalMessageSignature(signature);

  // 4. Build seal_approve transaction
  const keyId = REGISTRY_ID.slice(2) + deviceAddress.slice(2) +
                timestamp.toString(16).padStart(16, '0');

  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::registry::seal_approve`,
    arguments: [
      tx.pure.vector("u8", Array.from(Buffer.from(keyId, 'hex'))),
      tx.pure.address(deviceAddress),
      tx.object(REGISTRY_ID)
    ]
  });

  const txBytes = await tx.build({ client, onlyTransactionKind: true });

  // 5. Decrypt using SEAL
  const decryptedBytes = await sealClient.decrypt({
    data: encryptedData,
    sessionKey,
    txBytes
  });

  // 6. Parse JSON
  return JSON.parse(new TextDecoder().decode(decryptedBytes));
}
```

## Master's Thesis Context

This sequence diagram demonstrates:
1. **SEAL Threshold Encryption**: 2-of-3 key server architecture
2. **Programmable Access Control**: On-chain seal_approve policy verification
3. **Web3 UX**: SessionKey pattern reduces signature fatigue
4. **Privacy-Preserving**: Data encrypted on-chain, only authorized users decrypt
5. **Fault Tolerance**: System functions with 1 server offline
