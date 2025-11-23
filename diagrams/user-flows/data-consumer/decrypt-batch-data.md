# Data Consumer - Decrypt Batch Data Flow

```mermaid
---
title: Data Consumer - Decrypt Batch Data with SEAL
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  NavigateDevice[Navigate to Device Detail Page]

  ViewBatchList[View Batch History]
  CheckDecrypted{Data Decrypted?}
  ClickDecrypt[Click Decrypt Data Button]

  InitializeSEAL[Initialize SEAL Client]
  ConfigureKeyServers[Configure Key Servers 2-of-3]
  CreateSessionKey[Create SessionKey Object]

  GetPersonalMessage[Get Personal Message from SessionKey]
  DisplaySignaturePrompt[Display Wallet Signature Prompt]
  SignPersonalMessage[Sign Personal Message with Wallet]
  UserSigned{User Signed?}

  SetSignature[Set Signature on SessionKey]
  FetchBatches[Fetch All Encrypted Batches]

  LoopBatches[For Each Batch]
  CreateKeyId[Create SEAL Key ID]
  BuildSealApproveTx[Build seal_approve Transaction]
  CallSealApprove[Call registry::seal_approve]

  CheckWhitelist{User in Whitelist?}
  BuildTxBytes[Build Transaction Bytes]
  CallSEALDecrypt[Call SEAL Decrypt API]
  KeyServersDecrypt[Key Servers Decrypt Shares]
  CombineShares[Combine Shares 2-of-3]

  DecryptBatch[Decrypt Batch Payload]
  ParseJSON[Parse JSON Sensor Readings]
  StoreBatch[Store Decrypted Batch in State]

  AllBatchesDecrypted{All Batches Decrypted?}
  UnlockSensorTabs[Unlock Sensor Data Tabs]
  DisplayCharts[Display Time-Series Charts]
  EnableVerifyButton[Enable Verify History Button]

  DecryptComplete[Decryption Complete]
  End[End]

  AccessDenied[Access Denied: Not in Whitelist]
  SignatureRejected[User Rejected Signature]
  SEALError[SEAL Decryption Failed]
  RetryDecrypt[Retry Decryption]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- No --> End
  WalletConnected -- Yes --> NavigateDevice

  NavigateDevice --> ViewBatchList
  ViewBatchList --> CheckDecrypted
  CheckDecrypted -- Yes --> DisplayCharts
  CheckDecrypted -- No --> ClickDecrypt

  ClickDecrypt --> InitializeSEAL
  InitializeSEAL --> ConfigureKeyServers
  ConfigureKeyServers --> CreateSessionKey

  CreateSessionKey --> GetPersonalMessage
  GetPersonalMessage --> DisplaySignaturePrompt
  DisplaySignaturePrompt --> SignPersonalMessage
  SignPersonalMessage --> UserSigned

  UserSigned -- No --> SignatureRejected
  SignatureRejected --> End
  UserSigned -- Yes --> SetSignature

  SetSignature --> FetchBatches
  FetchBatches --> LoopBatches

  LoopBatches --> CreateKeyId
  CreateKeyId --> BuildSealApproveTx
  BuildSealApproveTx --> CallSealApprove
  CallSealApprove --> CheckWhitelist

  CheckWhitelist -- No --> AccessDenied
  AccessDenied --> End
  CheckWhitelist -- Yes --> BuildTxBytes

  BuildTxBytes --> CallSEALDecrypt
  CallSEALDecrypt --> KeyServersDecrypt
  KeyServersDecrypt --> CombineShares
  CombineShares --> DecryptBatch

  DecryptBatch --> ParseJSON
  ParseJSON --> StoreBatch
  StoreBatch --> AllBatchesDecrypted

  AllBatchesDecrypted -- No --> LoopBatches
  AllBatchesDecrypted -- Yes --> UnlockSensorTabs

  UnlockSensorTabs --> DisplayCharts
  DisplayCharts --> EnableVerifyButton
  EnableVerifyButton --> DecryptComplete
  DecryptComplete --> End

  CallSEALDecrypt -.-> SEALError
  SEALError --> RetryDecrypt
  RetryDecrypt --> CallSEALDecrypt

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:2px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:2px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:2px
  classDef errorAction fill:#E74C3C,stroke:#333,stroke-width:2px
  classDef successAction fill:#2ECC71,stroke:#333,stroke-width:2px

  class CallSealApprove,CheckWhitelist,BuildTxBytes onChainAction
  class InitializeSEAL,ConfigureKeyServers,CreateSessionKey,CallSEALDecrypt,KeyServersDecrypt,CombineShares sealAction
  class ConnectWallet,ClickDecrypt,DisplaySignaturePrompt,DisplayCharts uiAction
  class AccessDenied,SignatureRejected,SEALError,RetryDecrypt errorAction
  class UnlockSensorTabs,DecryptComplete successAction
```

## Flow Details

### Phase 1: Wallet Connection and Navigation
**UI Component**: `vercel-app/src/app/devices/[id]/page.tsx`

User navigates to device detail page and sees encrypted batch list:
```typescript
const currentAccount = useCurrentAccount();
if (!currentAccount) {
  return <ConnectButton />;
}

// Display batch history with "Decrypt Data" button
<Button onClick={handleDecryptAllData} disabled={isDecrypted}>
  {isDecrypted ? <LockOpen /> Data Unlocked : <Lock /> Decrypt Data}
</Button>
```

### Phase 2: SEAL Client Initialization
**Helper**: `vercel-app/src/helpers/sui/decrypt-batch.ts`

**Step 1: Initialize SEAL Client**
```typescript
import { SealClient, SessionKey } from '@mysten/seal';

const sealClient = new SealClient({
  suiClient: client,
  serverConfigs: SEAL_SERVER_CONFIGS,
  verifyKeyServers: false, // Skip verification for faster initialization
});
```

**Step 2: Configure Key Servers (2-of-3 Threshold)**
```typescript
const SEAL_SERVER_CONFIGS = [
  {
    url: 'https://seal-server-1.example.com',
    publicKey: 'server1_public_key',
  },
  {
    url: 'https://seal-server-2.example.com',
    publicKey: 'server2_public_key',
  },
  {
    url: 'https://seal-server-3.example.com',
    publicKey: 'server3_public_key',
  },
];
```

### Phase 3: SessionKey Creation and Wallet Signature
**Critical UX Moment**: Wallet signature prompt

**Step 1: Create SessionKey**
```typescript
const sessionKey = await SessionKey.create({
  address: userAddress,
  packageId: PACKAGE_ID,
  ttlMin: 10, // 10-minute session
  suiClient: client,
});
```

**Step 2: Get Personal Message**
```typescript
const message = sessionKey.getPersonalMessage();
// message is a Uint8Array containing the session proof
```

**Step 3: Sign with Wallet**
```typescript
import { useSignPersonalMessage } from '@mysten/dapp-kit';

const { mutateAsync: signPersonalMessage } = useSignPersonalMessage();

// Wallet popup appears with message to sign
const { signature } = await signPersonalMessage({ message });
```

**Wallet Displays**:
```
Sign Personal Message

Session Key Authorization
• Address: 0x1234...5678
• TTL: 10 minutes
• Package: 0xabcd...ef01

[Approve] [Reject]
```

**Step 4: Set Signature on SessionKey**
```typescript
// CRITICAL FIX: Extract signature string from object
sessionKey.setPersonalMessageSignature(signature);
```

### Phase 4: Batch Decryption Loop
**For each encrypted batch in DeviceHistory**:

#### Step 1: Create SEAL Key ID
```typescript
const keyId =
  REGISTRY_ID.slice(2) +              // Registry ID (64 hex chars)
  deviceAddress.slice(2) +            // Device address (64 hex chars)
  timestamp.toString(16).padStart(16, '0'); // Timestamp (16 hex chars)

// Example: "abc123...def456...00000001732406421"
```

#### Step 2: Build seal_approve Transaction
```typescript
const tx = new Transaction();
tx.moveCall({
  target: `${PACKAGE_ID}::registry::seal_approve`,
  arguments: [
    tx.pure.vector("u8", Array.from(Buffer.from(keyId, 'hex'))),
    tx.pure.address(deviceAddress),
    tx.object(REGISTRY_ID),
  ]
});
```

#### Step 3: Move Function Checks Whitelist
**Move Smart Contract**: `registry::seal_approve`

```move
public fun seal_approve(
  key_id: vector<u8>,
  device_address: address,
  registry: &Registry,
  ctx: &TxContext
): bool {
  // 1. Get DeviceHistory for device
  let device_history = get_device_history(registry, device_address);

  // 2. Get Whitelist from DeviceHistory
  let whitelist = get_whitelist(device_history);

  // 3. Check if tx sender is in allowed_users
  let sender = tx_context::sender(ctx);
  let is_allowed = vec_set::contains(&whitelist.allowed_users, &sender);

  is_allowed // Returns true/false
}
```

**Access Denied** if user not in whitelist → Flow ends

#### Step 4: Build Transaction Bytes
```typescript
const txBytes = await tx.build({
  client,
  onlyTransactionKind: true, // Don't include gas/sender
});
```

#### Step 5: Call SEAL Decrypt API
```typescript
const decryptedBytes = await sealClient.decrypt({
  data: encryptedData,      // Encrypted batch from blockchain
  sessionKey,               // SessionKey with wallet signature
  txBytes,                  // seal_approve transaction bytes
});
```

**SEAL Process**:
1. **Send to Key Servers**: SEAL client sends decrypt request to all 3 servers
2. **Policy Check**: Each server executes `seal_approve` transaction to verify whitelist
3. **Decrypt Shares**: Servers that approve decrypt their key shares
4. **Threshold Combine**: SEAL client combines 2-of-3 shares to reconstruct encryption key
5. **Decrypt Data**: Use reconstructed key to decrypt batch payload

#### Step 6: Parse JSON
```typescript
const batchPayload: BatchPayload = JSON.parse(
  new TextDecoder().decode(decryptedBytes)
);

// Batch payload structure:
{
  device_address: "0x...",
  reading_count: 6,
  readings: [
    {
      timestamp: 1732406421000,
      reading_index: 0,
      temp: 36.5,
      oxyg: 98.0,
      co2: 400.0,
      heart_rate: 72.0
    },
    // ... 5 more readings
  ]
}
```

### Phase 5: UI Update with Decrypted Data
**State Management**:
```typescript
const [isDecrypted, setIsDecrypted] = useState(false);
const [decryptedBatches, setDecryptedBatches] = useState<BatchPayload[]>([]);

// After all batches decrypted
setDecryptedBatches(allDecryptedBatches);
setIsDecrypted(true);
```

**UI Changes**:
1. **Unlock Sensor Tabs**: Remove lock icons, enable tab switching
2. **Display Charts**: Show time-series charts with real sensor data
3. **Current Values**: Display latest sensor values from latest batch
4. **Enable Verify Button**: Allow Merkle verification

**Sensor Chart Example**:
```typescript
function processSensorData(batches: BatchPayload[], sensorName: string) {
  const data: { time: string; value: number }[] = [];

  batches.forEach((batch) => {
    batch.readings.forEach((reading) => {
      data.push({
        time: new Date(reading.timestamp).toLocaleTimeString(),
        value: reading[sensorName],
      });
    });
  });

  return data.sort((a, b) => a.timestamp - b.timestamp);
}

<LineChart
  data={processSensorData(decryptedBatches, 'temp')}
  dataKey="value"
  xAxisKey="time"
/>
```

## SEAL Architecture Details

### Threshold Encryption (2-of-3)
- **Total Key Servers**: 3
- **Required for Decryption**: 2
- **Fault Tolerance**: 1 server can be offline

**Advantages**:
- No single point of failure
- Enhanced security (compromise 1 server ≠ decrypt data)
- High availability (1 server down ≠ service unavailable)

### SessionKey Security
**Purpose**: Temporary credential to avoid signing every batch decryption

**Properties**:
- **TTL**: 10 minutes (configurable)
- **Bound to Address**: Only valid for creating user's address
- **Single Signature**: One wallet signature authorizes multiple decryptions
- **Revocable**: Expires after TTL

**Security Guarantee**:
- User proves wallet ownership once (signature)
- SessionKey used for multiple batch decryptions within TTL
- Cannot be reused after expiration

### seal_approve Transaction
**Purpose**: Programmable access control check executed by key servers

**Process**:
1. Key server receives decrypt request with txBytes
2. Server executes Move function `seal_approve` on Sui
3. Function checks if requester is in device whitelist
4. Returns boolean: true = decrypt share, false = deny

**On-Chain Verification**:
- Immutable access control (stored on blockchain)
- Transparent audit trail (all checks logged)
- Real-time updates (whitelist changes immediate)

## Error Handling

### Signature Errors
**User Rejects Signature**:
```typescript
signPersonalMessage({ message })
  .then(({ signature }) => {
    // Success: Continue decryption
  })
  .catch((error) => {
    toast.error('Signature required to decrypt data');
    // Flow ends
  });
```

### Access Denied Errors
**Not in Whitelist**:
```move
// seal_approve returns false
// SEAL servers refuse to decrypt shares
```

**UI Display**:
```typescript
if (!isAllowed) {
  return (
    <Alert variant="destructive">
      <ShieldX />
      <AlertTitle>Access Denied</AlertTitle>
      <AlertDescription>
        You do not have permission to decrypt this device's data.
        Contact the device owner to request access.
      </AlertDescription>
    </Alert>
  );
}
```

### SEAL Decryption Errors
**Key Server Timeout**:
- Retry up to 3 times with exponential backoff
- Display progress indicator during retries
- Show error if all retries fail

**Insufficient Servers**:
- Need 2-of-3 servers responsive
- If only 1 server responds → error
- Display "SEAL service temporarily unavailable"

**Invalid Encrypted Data**:
- Corrupted data on blockchain (rare)
- Display "Data integrity error"
- Log error for investigation

## Performance Considerations

**Batch Decryption Timing**:
- **Per Batch**: ~2-3 seconds (SEAL API calls)
- **10 Batches**: ~25 seconds total
- **Progress Indicator**: Show "Decrypting batch X of Y..."

**Optimization**:
- Decrypt batches in parallel (up to 3 concurrent)
- Cache decrypted data in component state
- Persist to localStorage for session resume

**SessionKey Efficiency**:
- **Without SessionKey**: N signatures for N batches
- **With SessionKey**: 1 signature for unlimited batches (within TTL)
- **UX Improvement**: Significantly better user experience

## Security Considerations

1. **Access Control**: Blockchain-enforced whitelist (immutable, transparent)
2. **Threshold Encryption**: 2-of-3 servers prevent single point of failure
3. **SessionKey TTL**: Limits window of potential misuse
4. **Wallet Signature**: Proves user ownership of address
5. **No Plaintext Storage**: Decrypted data only in memory/localStorage (not blockchain)

## Next Steps

After successful decryption:
- **[Verify Merkle History](./verify-merkle-history.md)** - Verify data integrity
- **Export Data**: Download decrypted sensor readings as CSV/JSON
- **Analyze Trends**: Use time-series charts for health insights

## Related Flows

- **[Manage Access](../iot-provider/manage-access.md)** - How users get added to whitelist
- **[Submit Batch Data](../device/submit-batch-data.md)** - How encrypted batches are created
- **[Verify Merkle History](./verify-merkle-history.md)** - Next step after decryption
