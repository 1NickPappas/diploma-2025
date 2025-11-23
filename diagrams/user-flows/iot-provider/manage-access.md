# IoT Provider - Manage Device Access Flow

```mermaid
---
title: IoT Provider Manage Device Access (Grant/Revoke)
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  NavigateDeviceDetail[Navigate to Device Detail Page]

  ViewAllowedUsers[View Allowed Users List]
  SelectAction{Action Type?}

  %% Grant Access Flow
  ClickGrantAccess[Click Grant Access]
  EnterUserAddress[Enter User Address to Grant]
  ValidateUserAddress{Address Valid?}
  CheckNotInList{User Not Already Allowed?}

  BuildGrantTx[Build Grant Access Transaction]
  CallGrantAccess[Call registry::grant_device_access]
  SignGrantTx[Sign Transaction with Wallet]
  GrantSigned{Transaction Signed?}

  SubmitGrantTx[Submit Grant Transaction]
  WaitGrantConfirmation[Wait for Confirmation]
  GrantSuccess{Transaction Success?}

  AddToWhitelist[Add User to Whitelist]
  GrantComplete[Access Granted Successfully]

  %% Revoke Access Flow
  ClickRevokeAccess[Click Revoke Access on User]
  ConfirmRevoke{Confirm Revoke?}

  BuildRevokeTx[Build Revoke Access Transaction]
  CallRevokeAccess[Call registry::revoke_device_access]
  SignRevokeTx[Sign Transaction with Wallet]
  RevokeSigned{Transaction Signed?}

  SubmitRevokeTx[Submit Revoke Transaction]
  WaitRevokeConfirmation[Wait for Confirmation]
  RevokeSuccess{Transaction Success?}

  RemoveFromWhitelist[Remove User from Whitelist]
  RevokeComplete[Access Revoked Successfully]

  %% Common Flow
  RefreshUserList[Refresh Allowed Users List]
  DisplaySuccess[Display Success Message]
  End[End]

  %% Error States
  ValidationError[Show Validation Error]
  AlreadyAllowed[User Already Has Access]
  CannotRevokeOwner[Cannot Revoke Owner Access]
  TransactionError[Show Transaction Error]
  UserCancelled[User Cancelled]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- No --> End
  WalletConnected -- Yes --> NavigateDeviceDetail

  NavigateDeviceDetail --> ViewAllowedUsers
  ViewAllowedUsers --> SelectAction

  %% Grant Flow
  SelectAction -- Grant --> ClickGrantAccess
  ClickGrantAccess --> EnterUserAddress
  EnterUserAddress --> ValidateUserAddress

  ValidateUserAddress -- No --> ValidationError
  ValidationError --> EnterUserAddress
  ValidateUserAddress -- Yes --> CheckNotInList

  CheckNotInList -- No, Already Allowed --> AlreadyAllowed
  AlreadyAllowed --> ViewAllowedUsers
  CheckNotInList -- Yes, New User --> BuildGrantTx

  BuildGrantTx --> CallGrantAccess
  CallGrantAccess --> SignGrantTx
  SignGrantTx --> GrantSigned

  GrantSigned -- No --> UserCancelled
  GrantSigned -- Yes --> SubmitGrantTx

  SubmitGrantTx --> WaitGrantConfirmation
  WaitGrantConfirmation --> GrantSuccess

  GrantSuccess -- No --> TransactionError
  GrantSuccess -- Yes --> AddToWhitelist

  AddToWhitelist --> GrantComplete
  GrantComplete --> RefreshUserList

  %% Revoke Flow
  SelectAction -- Revoke --> ClickRevokeAccess
  ClickRevokeAccess --> ConfirmRevoke

  ConfirmRevoke -- No --> ViewAllowedUsers
  ConfirmRevoke -- Yes --> BuildRevokeTx

  BuildRevokeTx --> CallRevokeAccess
  CallRevokeAccess --> SignRevokeTx
  SignRevokeTx --> RevokeSigned

  RevokeSigned -- No --> UserCancelled
  RevokeSigned -- Yes --> SubmitRevokeTx

  SubmitRevokeTx --> WaitRevokeConfirmation
  WaitRevokeConfirmation --> RevokeSuccess

  RevokeSuccess -- No --> TransactionError
  RevokeSuccess -- Yes --> RemoveFromWhitelist

  RemoveFromWhitelist --> RevokeComplete
  RevokeComplete --> RefreshUserList

  %% Common End
  RefreshUserList --> DisplaySuccess
  DisplaySuccess --> ViewAllowedUsers
  ViewAllowedUsers --> End
  UserCancelled --> End
  TransactionError --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:2px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:2px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:2px
  classDef errorAction fill:#E74C3C,stroke:#333,stroke-width:2px

  class CallGrantAccess,CallRevokeAccess,SubmitGrantTx,SubmitRevokeTx,AddToWhitelist,RemoveFromWhitelist onChainAction
  class ConnectWallet,EnterUserAddress,ClickGrantAccess,ClickRevokeAccess,DisplaySuccess uiAction
  class ValidationError,AlreadyAllowed,CannotRevokeOwner,TransactionError,UserCancelled errorAction
```

## Flow Details

### Phase 1: View Allowed Users
**UI Component**: `vercel-app/src/app/devices/[id]/page.tsx` - Access Management Tab

Display current whitelist:
```typescript
import { getAllowedUsers } from '@/helpers/sui/get-device-metadata';

const allowedUsers = await getAllowedUsers(suiClient, deviceHistoryId);

// Display list with owner badge
{allowedUsers.map((user) => (
  <div>
    <Badge>{user === owner ? 'Owner' : 'Consumer'}</Badge>
    <span>{formatAddress(user)}</span>
    {user !== owner && (
      <Button onClick={() => handleRevoke(user)}>Revoke</Button>
    )}
  </div>
))}
```

### Phase 2A: Grant Access Flow

#### Step 1: Enter User Address
**UI Component**: Input field + validation

```typescript
const [newUserAddress, setNewUserAddress] = useState('');
const [validationError, setValidationError] = useState('');

const validateAddress = (address: string) => {
  if (!address.startsWith('0x') || address.length !== 66) {
    setValidationError('Invalid Sui address format');
    return false;
  }
  if (allowedUsers.includes(address)) {
    setValidationError('User already has access');
    return false;
  }
  return true;
};
```

#### Step 2: Build Grant Transaction
**Helper**: `vercel-app/src/helpers/sui/manage-device-access.ts`

```typescript
function createGrantAccessTransaction(
  deviceAddress: string,
  userAddress: string
): Transaction {
  const tx = new Transaction();

  tx.moveCall({
    target: `${PACKAGE_ID}::registry::grant_device_access`,
    arguments: [
      tx.object(REGISTRY_ID),        // Registry object
      tx.pure.address(deviceAddress), // Device address
      tx.pure.address(userAddress),   // User to grant access
    ],
  });

  return tx;
}
```

#### Step 3: Sign and Submit
**UI Component**: Wallet signature + transaction submission

```typescript
const handleGrantAccess = async () => {
  if (!validateAddress(newUserAddress)) return;

  const tx = createGrantAccessTransaction(deviceId, newUserAddress);

  signAndExecuteTransaction(
    { transaction: tx },
    {
      onSuccess: (result) => {
        toast.success('Access granted successfully');
        refreshAllowedUsers();
      },
      onError: (error) => {
        toast.error(`Failed to grant access: ${error.message}`);
      },
    }
  );
};
```

#### Step 4: On-Chain Update
**Move Smart Contract**: `registry::grant_device_access`

```move
public entry fun grant_device_access(
  registry: &mut Registry,
  device_address: address,
  user_address: address,
  ctx: &mut TxContext
)
```

**State Change**:
- Fetch Whitelist object from DeviceHistory
- Add `user_address` to `allowed_users` VecSet
- Emit `AccessGranted` event

**Storage Structure**:
```
DeviceHistory Object
  └─ Dynamic Field: "whitelist"
       └─ Whitelist Object
            └─ allowed_users: [owner_address, new_user_address]
```

### Phase 2B: Revoke Access Flow

#### Step 1: Select User to Revoke
**UI Component**: Revoke button on user list item

```typescript
const [userToRevoke, setUserToRevoke] = useState<string | null>(null);

const handleRevokeClick = (userAddress: string) => {
  if (userAddress === owner) {
    toast.error('Cannot revoke owner access');
    return;
  }
  setUserToRevoke(userAddress);
  // Show confirmation dialog
};
```

#### Step 2: Build Revoke Transaction
**Helper**: `vercel-app/src/helpers/sui/manage-device-access.ts`

```typescript
function createRevokeAccessTransaction(
  deviceAddress: string,
  userAddress: string
): Transaction {
  const tx = new Transaction();

  tx.moveCall({
    target: `${PACKAGE_ID}::registry::revoke_device_access`,
    arguments: [
      tx.object(REGISTRY_ID),        // Registry object
      tx.pure.address(deviceAddress), // Device address
      tx.pure.address(userAddress),   // User to revoke access
    ],
  });

  return tx;
}
```

#### Step 3: Sign and Submit
**UI Component**: Confirmation dialog + wallet signature

```typescript
const handleRevokeAccess = async () => {
  if (!userToRevoke) return;

  const tx = createRevokeAccessTransaction(deviceId, userToRevoke);

  signAndExecuteTransaction(
    { transaction: tx },
    {
      onSuccess: (result) => {
        toast.success('Access revoked successfully');
        setUserToRevoke(null);
        refreshAllowedUsers();
      },
      onError: (error) => {
        toast.error(`Failed to revoke access: ${error.message}`);
      },
    }
  );
};
```

#### Step 4: On-Chain Update
**Move Smart Contract**: `registry::revoke_device_access`

```move
public entry fun revoke_device_access(
  registry: &mut Registry,
  device_address: address,
  user_address: address,
  ctx: &mut TxContext
)
```

**State Change**:
- Fetch Whitelist object from DeviceHistory
- Remove `user_address` from `allowed_users` VecSet
- Emit `AccessRevoked` event

**Storage Structure**:
```
DeviceHistory Object
  └─ Dynamic Field: "whitelist"
       └─ Whitelist Object
            └─ allowed_users: [owner_address] // User removed
```

## Transaction Parameters

### registry::grant_device_access
```move
public entry fun grant_device_access(
  registry: &mut Registry,
  device_address: address,
  user_address: address,
  ctx: &mut TxContext
)
```

**Requirements**:
- Sender must be device owner
- User address must be valid Sui address
- User must not already have access

### registry::revoke_device_access
```move
public entry fun revoke_device_access(
  registry: &mut Registry,
  device_address: address,
  user_address: address,
  ctx: &mut TxContext
)
```

**Requirements**:
- Sender must be device owner
- User address must be in whitelist
- Cannot revoke owner's own access

## SEAL Access Control Integration

### How Whitelist Affects SEAL Decryption

**SEAL Policy Check**:
When a user attempts to decrypt a batch, the SEAL system checks the whitelist:

```typescript
// In decrypt-batch.ts
const tx = new Transaction();
tx.moveCall({
  target: `${PACKAGE_ID}::registry::seal_approve`,
  arguments: [
    tx.pure.vector("u8", Array.from(Buffer.from(keyId, 'hex'))),
    tx.pure.address(deviceAddress),
    tx.object(REGISTRY_ID),
  ]
});

// Move function checks:
// 1. Does DeviceHistory exist for device?
// 2. Is tx sender in the whitelist?
// 3. Return true/false for SEAL decryption approval
```

**Access Scenarios**:
1. **Owner** (always in whitelist): Can decrypt all batches
2. **Granted User** (added to whitelist): Can decrypt all batches
3. **Revoked User** (removed from whitelist): Cannot decrypt any batches
4. **Never Granted User**: Cannot decrypt any batches

### Real-Time Access Updates

**Grant Access**:
- User immediately gains decrypt ability for ALL batches (past and future)
- No batch-level granularity (all-or-nothing access)

**Revoke Access**:
- User immediately loses decrypt ability for ALL batches
- Previously decrypted data remains accessible locally (cannot be revoked)

## Error Handling

**Validation Errors**:
- Invalid address format → "Invalid Sui address (must start with 0x and be 66 characters)"
- User already allowed → "User already has access to this device"
- Cannot revoke owner → "Cannot revoke device owner's access"

**Transaction Errors**:
- Not device owner → "Only device owner can manage access"
- User not in whitelist (revoke) → "User does not have access to this device"
- Insufficient gas → "Insufficient SUI balance for gas fee"

**UI Errors**:
- Network timeout → "Transaction timeout, please try again"
- User cancellation → "Transaction cancelled by user"

## Best Practices

1. **Grant Access Conservatively**: Only grant access to trusted users
2. **Regular Audits**: Periodically review allowed users list
3. **Immediate Revocation**: Revoke access immediately when no longer needed
4. **Owner Retention**: Owner cannot be removed from whitelist (built-in safeguard)
5. **Batch Access**: Remember that access is all-or-nothing (all batches, not selective)

## Related Flows

- **[Add Device](./add-device.md)** - Initial device registration (owner auto-added to whitelist)
- **[Decrypt Batch Data](../data-consumer/decrypt-batch-data.md)** - Consumer uses granted access to decrypt
- **[Submit Batch Data](../device/submit-batch-data.md)** - Device submits encrypted data (requires owner)
