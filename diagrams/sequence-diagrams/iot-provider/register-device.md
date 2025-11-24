# Device Registration Sequence Diagram

This sequence diagram shows the complete device registration flow including wallet signature and on-chain object creation.

## Sequence Diagram

```mermaid
sequenceDiagram
    actor Provider as IoT Provider
    box Web Application
    participant UI as Web UI
    participant Wallet as Sui Wallet
    end
    participant Sui as Sui Blockchain

    Note over Provider,Sui: Phase 1: Wallet Connection

    Provider->>UI: Click "Connect Wallet"
    activate UI
    UI->>Wallet: requestConnection()
    activate Wallet
    Wallet-->>Provider: Show connection approval popup
    Provider->>Wallet: Approve connection
    Wallet-->>UI: currentAccount(address, publicKey)
    deactivate Wallet
    UI-->>Provider: Display connected address
    deactivate UI

    Note over Provider,Sui: Phase 2: Device Information Entry

    Provider->>UI: Navigate to "Add Device" page
    activate UI
    Provider->>UI: Enter device name
    Provider->>UI: Enter device address
    Provider->>UI: Select sensor types
    UI->>UI: Validate inputs
    Note right of UI: Check name length, address format, sensors count
    deactivate UI

    Note over Provider,Sui: Phase 3: Transaction Building & Signature

    Provider->>UI: Click "Register Device"
    activate UI

    UI->>UI: Build transaction
    UI->>UI: tx.moveCall(registry::add_device)
    Note right of UI: Arguments: registry, device_address, name, sensors

    UI->>Wallet: signAndExecuteTransaction(tx)
    activate Wallet
    Wallet-->>Provider: Show transaction popup
    Note left of Provider: Move call: registry::add_device with gas fee

    alt Provider Approves
        Provider->>Wallet: Click "Approve"
        Wallet->>Wallet: Sign with private key
        Wallet-->>UI: signature + transactionBytes
    else Provider Rejects
        Provider->>Wallet: Click "Reject"
        Wallet-->>UI: Error: User rejected
        UI-->>Provider: Show cancellation message
        Note over UI: Flow ends
    end
    deactivate Wallet

    Note over UI,Sui: Phase 4: Blockchain Execution

    UI->>Sui: submitTransaction(signedTx)
    activate Sui

    Sui->>Sui: Verify signature
    Sui->>Sui: Execute registry::add_device()
    Sui->>Sui: INSERT DeviceData in registry
    Sui->>Sui: UPDATE owners table
    Sui->>Sui: CREATE DeviceHistory object
    Note right of Sui: Initialize: merkle_root empty, batch_index 0
    Sui->>Sui: CREATE Whitelist dynamic field
    Note right of Sui: Add owner to allowed_users
    Sui->>Sui: emit DeviceRegistered event

    Sui-->>UI: TransactionDigest + status: success
    deactivate Sui

    Note over Provider,UI: Phase 5: Success Confirmation

    UI-->>Provider: Show success toast
    UI->>UI: Navigate to dashboard
    UI->>Sui: fetchDevices(owner_address)
    activate Sui
    Sui-->>UI: Device list with new device
    deactivate Sui
    UI-->>Provider: Display device in dashboard
    Note left of Provider: Device ready for batch submission

    deactivate UI

    Note over Provider,Sui: Total time: ~5 seconds (including user approval)
```

## Detailed Flow Description

### Phase 1: Wallet Connection

**Participants**: IoT Provider, Web UI, Sui Wallet

**Process**:
1. Provider clicks "Connect Wallet" button
2. UI requests connection from wallet extension
3. Wallet shows connection approval popup
4. Provider approves connection
5. Wallet returns account information (address, public key)
6. UI displays connected address

**Code**:
```typescript
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';

const currentAccount = useCurrentAccount();
if (!currentAccount) {
  return <ConnectButton />;
}
```

**Timing**: ~1-2 seconds + user approval time

### Phase 2: Device Information Entry

**Participants**: IoT Provider, Web UI

**Process**:
1. Provider navigates to "Add Device" page
2. Provider enters device information:
   - **Device Name**: Human-readable identifier (e.g., "Patient Room 101 Monitor")
   - **Device Address**: Sui address of the device (0x...)
   - **Sensor Types**: Array of sensor types (e.g., ["temp", "oxyg", "co2", "heart_rate"])

3. UI validates inputs:
   - Device name: 3-100 characters
   - Device address: Valid Sui address format (0x followed by 64 hex chars)
   - Sensors: At least 1 sensor type selected

**Validation Code**:
```typescript
function validateInputs(name: string, address: string, sensors: string[]) {
  if (name.length < 3 || name.length > 100) {
    throw new Error('Device name must be 3-100 characters');
  }
  if (!address.match(/^0x[0-9a-fA-F]{64}$/)) {
    throw new Error('Invalid Sui address format');
  }
  if (sensors.length === 0) {
    throw new Error('At least one sensor type is required');
  }
}
```

**Timing**: Variable (user input time)

### Phase 3: Transaction Building & Signature

**Participants**: IoT Provider, Web UI, Sui Wallet

**Process**:

1. **Build Transaction**:
   ```typescript
   import { Transaction } from '@mysten/sui/transactions';

   const tx = new Transaction();
   tx.moveCall({
     target: `${PACKAGE_ID}::registry::add_device`,
     arguments: [
       tx.object(REGISTRY_ID),
       tx.pure.address(deviceAddress),
       tx.pure.string(deviceName),
       tx.pure.vector("string", sensors)
     ]
   });
   ```

2. **Request Wallet Signature**:
   ```typescript
   import { useSignAndExecuteTransaction } from '@mysten/dapp-kit';

   const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();

   signAndExecuteTransaction(
     { transaction: tx },
     {
       onSuccess: (result) => {
         console.log('Device registered:', result.digest);
       },
       onError: (error) => {
         console.error('Registration failed:', error);
       }
     }
   );
   ```

3. **Wallet Popup**:
   ```
   Transaction Details

   Move Call: registry::add_device
   • Registry: 0xabc...
   • Device: 0x123...
   • Name: Patient Room 101 Monitor
   • Sensors: temp, oxyg, co2, heart_rate
   Gas Fee: ~0.001 SUI

   [Approve]  [Reject]
   ```

4. **Provider Approval**: Provider reviews and approves transaction

**Timing**: ~1-2 seconds + user approval time

### Phase 4: Blockchain Execution

**Participants**: Web UI, Sui Blockchain

**Move Call**: `registry::add_device`

**Function Signature**:
```move
public entry fun add_device(
    registry: &mut Registry,
    device_address: address,
    device_name: String,
    sensors: vector<String>,
    ctx: &mut TxContext
)
```

**On-Chain Operations**:

1. **Verify Signature**: Blockchain verifies transaction signature

2. **Insert DeviceData**:
   ```move
   let device_data = DeviceData {
       device_address,
       device_name,
       sensors,
       owner: tx_context::sender(ctx)
   };
   table::add(&mut registry.device_data, device_address, device_data);
   ```

3. **Update Owners Table**:
   ```move
   let owner = tx_context::sender(ctx);
   if (!table::contains(&registry.owners, owner)) {
       table::add(&mut registry.owners, owner, vector::empty());
   }
   let devices = table::borrow_mut(&mut registry.owners, owner);
   vector::push_back(devices, device_address);
   ```

4. **Create DeviceHistory Object**:
   ```move
   let device_history = DeviceHistory {
       id: object::new(ctx),
       device_address,
       merkle_root: vector::empty(),  // Initially empty
       batch_index: 0,
       last_update_timestamp: 0,
       owner
   };

   // Add as dynamic field to registry
   df::add(&mut registry.id, device_address, device_history);
   ```

5. **Create Whitelist Dynamic Field**:
   ```move
   let whitelist = Whitelist {
       id: object::new(ctx),
       allowed_users: vec_set::singleton(owner)  // Owner auto-added
   };

   // Add as dynamic field to DeviceHistory
   df::add(&mut device_history.id, b"whitelist", whitelist);
   ```

6. **Emit Event**:
   ```move
   event::emit(DeviceRegistered {
       device_address,
       device_name,
       owner,
       timestamp: tx_context::epoch_timestamp_ms(ctx)
   });
   ```

**Storage Structure After Registration**:
```
Registry Object (Shared)
  └─ Dynamic Field: device_address
       └─ DeviceHistory Object
            ├─ device_address: 0x123...
            ├─ merkle_root: [] (empty)
            ├─ batch_index: 0
            ├─ last_update_timestamp: 0
            ├─ owner: 0xabc... (provider address)
            └─ Dynamic Field: "whitelist"
                 └─ Whitelist Object
                      └─ allowed_users: [0xabc...]
```

**Timing**: 3-5 seconds (network latency + consensus)

### Phase 5: Success Confirmation

**Participants**: Web UI, IoT Provider, Sui Blockchain

**Process**:

1. **Show Success Toast**:
   ```typescript
   toast.success('Device registered successfully!');
   ```

2. **Navigate to Dashboard**:
   ```typescript
   router.push('/dashboard');
   ```

3. **Fetch Updated Device List**:
   ```typescript
   const devices = await fetchDevices(client, ownerAddress);
   ```

4. **Display Device**:
   - Device appears in dashboard
   - Shows "No batches yet" status
   - Enable "Submit Data" and "Manage Access" actions

**Timing**: ~500ms (navigation + data fetch)

## Timing Summary

| Phase | Duration | Description |
|-------|----------|-------------|
| **Wallet Connection** | ~1-2s + user | Connect wallet extension |
| **Device Entry** | Variable | User inputs device information |
| **Transaction Build** | <100ms | Build Move call transaction |
| **Wallet Signature** | ~1-2s + user | Sign transaction with wallet |
| **Blockchain TX** | 3-5s | Submit transaction + confirmation |
| **UI Update** | ~500ms | Navigate + fetch device list |
| **Total** | **~7s + user time** | Complete registration flow |

## Error Scenarios

### Invalid Device Address

**Detection**: Validation error before transaction

**UI Display**: "Invalid Sui address (must start with 0x and be 66 characters)"

**Recovery**: Provider corrects address format

### Duplicate Device

**Detection**: Move assertion failure on-chain

**Error**: "Device with this address is already registered"

**Recovery**: Provider uses different device address

### Insufficient Gas

**Detection**: Transaction execution error

**Error**: "Insufficient SUI balance for gas fee"

**Recovery**: Provider adds SUI to wallet

### User Rejects Transaction

**Detection**: Wallet returns error

**UI Display**: "Transaction cancelled by user"

**Recovery**: Provider can retry registration

## Security Considerations

1. **Owner Verification**: Only transaction sender becomes device owner
2. **Automatic Whitelist**: Owner automatically added to allowed_users
3. **Immutable Ownership**: Device owner cannot be changed (by design)
4. **Gas Payment**: Provider pays gas fee for registration
5. **Address Uniqueness**: Each device address can only be registered once

## Next Steps After Registration

1. **Submit Data**: Device can start submitting encrypted batches
2. **Manage Access**: Owner can grant access to data consumers
3. **Monitor Status**: View device in dashboard with real-time updates

## Related Documentation

- **User Flow**: [Add Device](../../user-flows/iot-provider/add-device.md)
- **Smart Contract**: `smart-contract/iot_data_management/sources/registry.move` (add_device)
- **Frontend Implementation**: `vercel-app/src/helpers/sui/add-new-device.ts`
- **Device Submission**: [Submit Batch Data](../device/submit-batch-data.md)

## Master's Thesis Context

This sequence diagram demonstrates:
1. **Web3 Wallet Integration**: Sui dApp Kit for wallet connection and signatures
2. **On-Chain Object Creation**: DeviceHistory and Whitelist objects initialized
3. **Automatic Access Control**: Owner auto-added to whitelist for data access
4. **Blockchain Transaction Flow**: From UI action to on-chain state changes
5. **User-Friendly UX**: Clear approval prompts and success confirmations
