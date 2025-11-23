# IoT Provider - Add Device Flow

```mermaid
---
title: IoT Provider Add Device
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  NavigateAddDevice[Navigate to Add Device Page]

  EnterDeviceName[Enter Device Name]
  EnterDeviceAddress[Enter Device Address]
  SelectSensors[Select Sensor Types]
  ValidateInputs{Inputs Valid?}

  BuildTransaction[Build Sui Transaction]
  CallAddDevice[Call registry::add_device]
  SignTransaction[Sign Transaction with Wallet]
  TransactionSigned{Transaction Signed?}

  SubmitToBlockchain[Submit to Sui Blockchain]
  WaitConfirmation[Wait for Transaction Confirmation]
  TransactionSuccess{Transaction Success?}

  CreateDeviceHistory[DeviceHistory Object Created]
  InitializeMerkleRoot[Initialize Merkle Root = empty]
  SetBatchIndex[Set Batch Index = 0]

  DeviceRegistered[Device Registered Successfully]
  DisplaySuccess[Display Success Message]
  NavigateToDashboard[Navigate to Dashboard]
  End[End]

  ValidationError[Show Validation Error]
  TransactionError[Show Transaction Error]
  UserCancelled[User Cancelled]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- No --> End
  WalletConnected -- Yes --> NavigateAddDevice

  NavigateAddDevice --> EnterDeviceName
  EnterDeviceName --> EnterDeviceAddress
  EnterDeviceAddress --> SelectSensors
  SelectSensors --> ValidateInputs

  ValidateInputs -- No --> ValidationError
  ValidationError --> EnterDeviceName
  ValidateInputs -- Yes --> BuildTransaction

  BuildTransaction --> CallAddDevice
  CallAddDevice --> SignTransaction
  SignTransaction --> TransactionSigned

  TransactionSigned -- No --> UserCancelled
  UserCancelled --> End
  TransactionSigned -- Yes --> SubmitToBlockchain

  SubmitToBlockchain --> WaitConfirmation
  WaitConfirmation --> TransactionSuccess

  TransactionSuccess -- No --> TransactionError
  TransactionError --> End
  TransactionSuccess -- Yes --> CreateDeviceHistory

  CreateDeviceHistory --> InitializeMerkleRoot
  InitializeMerkleRoot --> SetBatchIndex
  SetBatchIndex --> DeviceRegistered

  DeviceRegistered --> DisplaySuccess
  DisplaySuccess --> NavigateToDashboard
  NavigateToDashboard --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:2px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:2px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:2px
  classDef errorAction fill:#E74C3C,stroke:#333,stroke-width:2px

  class CallAddDevice,SubmitToBlockchain,CreateDeviceHistory,InitializeMerkleRoot,SetBatchIndex onChainAction
  class ConnectWallet,EnterDeviceName,EnterDeviceAddress,SelectSensors,DisplaySuccess uiAction
  class ValidationError,TransactionError,UserCancelled errorAction
```

## Flow Details

### Phase 1: Wallet Connection
**UI Component**: `vercel-app/src/app/dashboard/page.tsx`

User connects Sui wallet using `@mysten/dapp-kit`:
```typescript
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';

const currentAccount = useCurrentAccount();
if (!currentAccount) {
  return <ConnectButton />;
}
```

### Phase 2: Device Information Entry
**UI Component**: `vercel-app/src/app/devices/add/page.tsx` (hypothetical)

**Required Fields**:
- **Device Name**: Human-readable identifier (e.g., "Patient Room 101 Monitor")
- **Device Address**: Sui address of the device (0x...)
- **Sensor Types**: Array of sensor types (e.g., ["temp", "oxyg", "co2", "heart_rate"])

**Validation Rules**:
- Device name: 3-100 characters
- Device address: Valid Sui address format (0x[64 hex chars])
- Sensors: At least 1 sensor type selected

### Phase 3: Transaction Building
**Helper**: `vercel-app/src/helpers/sui/add-new-device.ts`

```typescript
import { Transaction } from '@mysten/sui/transactions';

function createAddDeviceTransaction(
  deviceAddress: string,
  deviceName: string,
  sensors: string[]
): Transaction {
  const tx = new Transaction();

  tx.moveCall({
    target: `${PACKAGE_ID}::registry::add_device`,
    arguments: [
      tx.object(REGISTRY_ID),        // Registry object
      tx.pure.address(deviceAddress), // Device Sui address
      tx.pure.string(deviceName),     // Device display name
      tx.pure.vector("string", sensors), // Sensor types
    ],
  });

  return tx;
}
```

### Phase 4: Wallet Signature
**UI Component**: Wallet popup (handled by `@mysten/dapp-kit`)

User reviews transaction details:
- **Move Call**: `registry::add_device`
- **Registry**: Registry object ID
- **Device**: Device address and name
- **Sensors**: List of sensor types
- **Gas Fee**: ~0.001 SUI

User can:
- **Sign**: Approve transaction (continues flow)
- **Reject**: Cancel transaction (ends flow)

### Phase 5: Blockchain Submission
**Transaction Execution**:
```typescript
import { useSignAndExecuteTransaction } from '@mysten/dapp-kit';

const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();

signAndExecuteTransaction(
  { transaction: tx },
  {
    onSuccess: (result) => {
      console.log('Device added:', result.digest);
    },
    onError: (error) => {
      console.error('Transaction failed:', error);
    },
  }
);
```

### Phase 6: On-Chain State Changes
**Move Smart Contract**: `registry::add_device`

**Objects Created**:
1. **DeviceHistory Object** (dynamic field on Registry)
   ```move
   public struct DeviceHistory has key, store {
     id: UID,
     device_address: address,
     device_name: String,
     sensors: vector<String>,
     merkle_root: vector<u8>,      // Initially empty
     batch_index: u64,              // Initially 0
     last_update_timestamp: u64,    // Initially 0
     owner: address,                // Provider's address
   }
   ```

2. **Whitelist Object** (dynamic field on DeviceHistory)
   ```move
   public struct Whitelist has key, store {
     id: UID,
     allowed_users: VecSet<address>, // Initially contains owner only
   }
   ```

**Storage Structure**:
```
Registry Object (Shared)
  └─ Dynamic Field: "device_history_{device_address}"
       └─ DeviceHistory Object
            ├─ merkle_root: [] (empty)
            ├─ batch_index: 0
            ├─ last_update_timestamp: 0
            └─ Dynamic Field: "whitelist"
                 └─ Whitelist Object
                      └─ allowed_users: [owner_address]
```

### Phase 7: Success Confirmation
**UI Feedback**:
- Success toast notification
- Display device in dashboard
- Show "No batches yet" status
- Enable access management UI

## Transaction Parameters

### registry::add_device
```move
public entry fun add_device(
  registry: &mut Registry,
  device_address: address,
  device_name: String,
  sensors: vector<String>,
  ctx: &mut TxContext
)
```

**Parameters**:
- `registry`: Shared Registry object
- `device_address`: Sui address of the IoT device
- `device_name`: Human-readable device name
- `sensors`: Array of sensor type identifiers
- `ctx`: Transaction context (auto-injected)

**Sender Requirements**:
- Must be the IoT provider (will become device owner)
- Must have sufficient gas balance (~0.001 SUI)

## Error Handling

**Validation Errors**:
- Empty device name → "Device name is required"
- Invalid address format → "Invalid Sui address"
- No sensors selected → "At least one sensor type is required"
- Duplicate device address → "Device already registered"

**Transaction Errors**:
- Insufficient gas → "Insufficient SUI balance for gas fee"
- User rejection → "Transaction cancelled by user"
- Network timeout → "Transaction timeout, please try again"

**Blockchain Errors**:
- Device already exists → "Device with this address is already registered"
- Invalid registry object → "Registry not found or invalid"

## Next Steps

After successful device registration:
1. **Submit Data**: Device can start submitting encrypted batches
2. **Manage Access**: Owner can grant access to data consumers
3. **Monitor Status**: View device in dashboard with real-time updates
4. **Access Control**: Configure whitelist for data sharing

## Related Flows

- **[Submit Batch Data](../device/submit-batch-data.md)** - Device submits encrypted sensor data
- **[Manage Access](./manage-access.md)** - Grant/revoke access to data consumers
- **[Decrypt Batch Data](../data-consumer/decrypt-batch-data.md)** - Consumer decrypts device data
