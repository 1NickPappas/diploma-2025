# Access Management Sequence Diagram

This sequence diagram shows both grant and revoke access flows with whitelist updates and real-time SEAL policy enforcement.

## Sequence Diagram

```mermaid
sequenceDiagram
    actor Owner as Device Owner
    box Web Application
    participant UI as Web UI
    participant Wallet as Sui Wallet
    end
    participant Sui as Sui Blockchain

    Note over Owner,Sui: Grant Access Flow

    Owner->>UI: Navigate to device access management
    activate UI
    UI->>Sui: getAllowedUsers(device_history_id)
    activate Sui
    Sui-->>UI: Whitelist with allowed_users
    deactivate Sui
    UI-->>Owner: Display allowed users list
    deactivate UI

    Owner->>UI: Click "Grant Access"
    activate UI
    Owner->>UI: Enter consumer address
    UI->>UI: Validate address format
    UI->>UI: Check not already in whitelist
    deactivate UI

    Owner->>UI: Confirm grant
    activate UI

    UI->>UI: Build transaction
    UI->>UI: tx.moveCall(registry::grant_device_access)
    Note right of UI: Arguments: registry, device_address, user_address

    UI->>Wallet: signAndExecuteTransaction(tx)
    activate Wallet
    Wallet-->>Owner: Show transaction popup
    Note left of Owner: Move call: grant_device_access

    Owner->>Wallet: Approve
    Wallet->>Wallet: Sign with private key
    Wallet-->>UI: signature + transactionBytes
    deactivate Wallet

    UI->>Sui: submitTransaction(signedTx)
    activate Sui
    Sui->>Sui: Verify sender is device owner
    Sui->>Sui: GET Whitelist from DeviceHistory
    Sui->>Sui: INSERT user_address to allowed_users
    Sui->>Sui: emit AccessGranted event
    Sui-->>UI: TransactionDigest + success
    deactivate Sui

    UI-->>Owner: Show success toast
    UI->>Sui: getAllowedUsers(device_history_id)
    activate Sui
    Sui-->>UI: Updated whitelist with new user
    deactivate Sui
    UI-->>Owner: Display refreshed allowed users
    Note left of Owner: User can now decrypt all batches

    deactivate UI

    Note over Owner,Sui: Revoke Access Flow

    Owner->>UI: Click "Revoke" on user
    activate UI
    UI->>UI: Check user is not owner
    UI-->>Owner: Show confirmation dialog
    Note left of Owner: Revoke access for user?

    Owner->>UI: Confirm revoke
    UI->>UI: Build transaction
    UI->>UI: tx.moveCall(registry::revoke_device_access)
    Note right of UI: Arguments: registry, device_address, user_address

    UI->>Wallet: signAndExecuteTransaction(tx)
    activate Wallet
    Wallet-->>Owner: Show transaction popup
    Owner->>Wallet: Approve
    Wallet->>Wallet: Sign with private key
    Wallet-->>UI: signature + transactionBytes
    deactivate Wallet

    UI->>Sui: submitTransaction(signedTx)
    activate Sui
    Sui->>Sui: Verify sender is device owner
    Sui->>Sui: GET Whitelist from DeviceHistory
    Sui->>Sui: REMOVE user_address from allowed_users
    Sui->>Sui: emit AccessRevoked event
    Sui-->>UI: TransactionDigest + success
    deactivate Sui

    UI-->>Owner: Show success toast
    UI->>Sui: getAllowedUsers(device_history_id)
    activate Sui
    Sui-->>UI: Updated whitelist without user
    deactivate Sui
    UI-->>Owner: Display refreshed allowed users
    Note left of Owner: User can no longer decrypt batches

    deactivate UI

    Note over Owner,Sui: Total time: ~5 seconds per operation
```

## Detailed Flow Description

### Grant Access Flow

#### Phase 1: View Current Access

**Participants**: Device Owner, Web UI, Sui Blockchain

**Process**:
1. Owner navigates to device access management tab
2. UI fetches current whitelist from blockchain
3. Display list of allowed users with owner badge

**Code**:
```typescript
const whitelist = await client.getDynamicFieldObject({
  parentId: deviceHistoryId,
  name: { type: "vector<u8>", value: "whitelist" }
});

const allowedUsers = whitelist.data.content.fields.allowed_users;
```

**UI Display**:
```typescript
{allowedUsers.map(user => (
  <div>
    <Badge>{user === owner ? 'Owner' : 'Consumer'}</Badge>
    <span>{formatAddress(user)}</span>
    {user !== owner && (
      <Button onClick={() => handleRevoke(user)}>Revoke</Button>
    )}
  </div>
))}
```

**Timing**: ~200ms (blockchain query)

#### Phase 2: Enter Consumer Address

**Participants**: Device Owner, Web UI

**Process**:
1. Owner clicks "Grant Access" button
2. UI shows input dialog
3. Owner enters consumer Sui address
4. UI validates address format and checks not already in whitelist

**Validation**:
```typescript
function validateGrantAccess(address: string, whitelist: string[]) {
  if (!address.match(/^0x[0-9a-fA-F]{64}$/)) {
    throw new Error('Invalid Sui address format');
  }
  if (whitelist.includes(address)) {
    throw new Error('User already has access');
  }
}
```

**Timing**: Variable (user input time)

#### Phase 3: Build and Sign Transaction

**Participants**: Device Owner, Web UI, Sui Wallet

**Build Transaction**:
```typescript
const tx = new Transaction();
tx.moveCall({
  target: `${PACKAGE_ID}::registry::grant_device_access`,
  arguments: [
    tx.object(REGISTRY_ID),
    tx.pure.address(deviceAddress),
    tx.pure.address(userAddress)
  ]
});
```

**Wallet Approval**:
```
Transaction Details

Move Call: registry::grant_device_access
• Device: 0x123...
• Grant to: 0x456...
Gas Fee: ~0.001 SUI

[Approve]  [Reject]
```

**Timing**: ~1-2 seconds + user approval

#### Phase 4: Blockchain Execution (Grant)

**Participants**: Sui Blockchain

**Move Call**: `registry::grant_device_access`

**Function Signature**:
```move
public entry fun grant_device_access(
    registry: &mut Registry,
    device_address: address,
    user_address: address,
    ctx: &mut TxContext
)
```

**On-Chain Operations**:

1. **Verify Owner**:
   ```move
   let sender = tx_context::sender(ctx);
   let device_data = table::borrow(&registry.device_data, device_address);
   assert!(device_data.owner == sender, ENotDeviceOwner);
   ```

2. **Get Whitelist**:
   ```move
   let device_history = df::borrow_mut(&mut registry.id, device_address);
   let whitelist = df::borrow_mut(&mut device_history.id, b"whitelist");
   ```

3. **Add User**:
   ```move
   vec_set::insert(&mut whitelist.allowed_users, user_address);
   ```

4. **Emit Event**:
   ```move
   event::emit(AccessGranted {
       device_address,
       user_address,
       granted_by: sender,
       timestamp: tx_context::epoch_timestamp_ms(ctx)
   });
   ```

**Timing**: 3-5 seconds (transaction confirmation)

#### Phase 5: UI Update (Grant)

**Participants**: Web UI, Device Owner

**Process**:
1. Show success toast: "Access granted to 0x456..."
2. Fetch updated whitelist
3. Display refreshed allowed users list

**SEAL Integration**:
- User can immediately decrypt batches (real-time policy enforcement)
- Access applies to ALL batches (past and future)
- No batch-level granularity (all-or-nothing access)

**Timing**: ~500ms (fetch + UI update)

---

### Revoke Access Flow

#### Phase 1: Select User to Revoke

**Participants**: Device Owner, Web UI

**Process**:
1. Owner clicks "Revoke" button on user in list
2. UI checks user is not the owner (cannot revoke owner)
3. Show confirmation dialog

**Validation**:
```typescript
if (userAddress === owner) {
  toast.error('Cannot revoke owner access');
  return;
}
```

**Confirmation Dialog**:
```
Revoke Access

Revoke access for 0x456...?

User will no longer be able to decrypt any batches.

[Cancel]  [Confirm]
```

**Timing**: User decision time

#### Phase 2: Build and Sign Transaction

**Participants**: Device Owner, Web UI, Sui Wallet

**Build Transaction**:
```typescript
const tx = new Transaction();
tx.moveCall({
  target: `${PACKAGE_ID}::registry::revoke_device_access`,
  arguments: [
    tx.object(REGISTRY_ID),
    tx.pure.address(deviceAddress),
    tx.pure.address(userAddress)
  ]
});
```

**Timing**: ~1-2 seconds + user approval

#### Phase 3: Blockchain Execution (Revoke)

**Participants**: Sui Blockchain

**Move Call**: `registry::revoke_device_access`

**Function Signature**:
```move
public entry fun revoke_device_access(
    registry: &mut Registry,
    device_address: address,
    user_address: address,
    ctx: &mut TxContext
)
```

**On-Chain Operations**:

1. **Verify Owner**:
   ```move
   let sender = tx_context::sender(ctx);
   assert!(device_data.owner == sender, ENotDeviceOwner);
   ```

2. **Get Whitelist**:
   ```move
   let whitelist = df::borrow_mut(&mut device_history.id, b"whitelist");
   ```

3. **Remove User**:
   ```move
   vec_set::remove(&mut whitelist.allowed_users, &user_address);
   ```

4. **Emit Event**:
   ```move
   event::emit(AccessRevoked {
       device_address,
       user_address,
       revoked_by: sender,
       timestamp: tx_context::epoch_timestamp_ms(ctx)
   });
   ```

**Timing**: 3-5 seconds (transaction confirmation)

#### Phase 4: UI Update (Revoke)

**Participants**: Web UI, Device Owner

**Process**:
1. Show success toast: "Access revoked from 0x456..."
2. Fetch updated whitelist
3. Display refreshed allowed users (user removed)

**SEAL Integration**:
- User immediately loses decrypt ability for ALL batches
- Previously decrypted data remains in user's local storage (cannot be revoked)
- Future decryption attempts will fail at seal_approve check

**Timing**: ~500ms (fetch + UI update)

## Timing Summary

| Operation | Duration | Description |
|-----------|----------|-------------|
| **View Whitelist** | ~200ms | Fetch allowed users from blockchain |
| **Input Validation** | <100ms | Check address format and duplicates |
| **Transaction Build** | <100ms | Build Move call transaction |
| **Wallet Signature** | ~1-2s + user | Sign transaction with wallet |
| **Blockchain TX** | 3-5s | Submit transaction + confirmation |
| **UI Refresh** | ~500ms | Fetch updated whitelist + render |
| **Total (Grant)** | **~7s + user time** | Complete grant access flow |
| **Total (Revoke)** | **~7s + user time** | Complete revoke access flow |

## SEAL Access Control Integration

### How Whitelist Affects SEAL Decryption

**SEAL Policy Check** (during decryption):

When a user attempts to decrypt a batch, SEAL servers execute `seal_approve`:

```move
public fun seal_approve(
    key_id: vector<u8>,
    device_address: address,
    registry: &Registry,
    ctx: &TxContext
): bool {
    let device_history = get_device_history(registry, device_address);
    let whitelist = get_whitelist(device_history);
    let sender = tx_context::sender(ctx);
    vec_set::contains(&whitelist.allowed_users, &sender)
}
```

**Access Scenarios**:
- **User in whitelist** → `seal_approve` returns `true` → SEAL decrypts batch
- **User not in whitelist** → `seal_approve` returns `false` → Access denied

### Real-Time Access Updates

**Grant Access**:
- User immediately gains decrypt ability for ALL batches
- Access applies to past batches (already submitted)
- Access applies to future batches (not yet submitted)
- No time delay (whitelist check happens per decryption request)

**Revoke Access**:
- User immediately loses decrypt ability for ALL batches
- Previously decrypted data remains accessible locally
- Cannot revoke already-decrypted plaintext
- Future decrypt attempts fail immediately

### All-or-Nothing Access

**Batch-Level Granularity**: Not supported
- Cannot grant access to specific batches
- Cannot grant access to specific time ranges
- Access is device-level (all data or no data)

**Design Rationale**:
- Simplifies access control logic
- Reduces on-chain storage complexity
- Matches typical IoT data sharing use cases

## Error Scenarios

### Cannot Revoke Owner

**Detection**: UI validation before transaction

**Error**: "Cannot revoke owner access"

**Recovery**: N/A (owner always has access by design)

### User Already Has Access (Grant)

**Detection**: Validation before transaction

**Error**: "User already has access to this device"

**Recovery**: Owner can proceed without action

### User Not in Whitelist (Revoke)

**Detection**: Move assertion failure on-chain

**Error**: "User does not have access to this device"

**Recovery**: Owner refreshes whitelist to see current state

### Not Device Owner

**Detection**: Move assertion failure on-chain

**Error**: "Only device owner can manage access"

**Recovery**: Only owner can perform access management

## Security Considerations

1. **Owner-Only Control**: Only device owner can grant/revoke access
2. **Real-Time Enforcement**: Whitelist changes take effect immediately
3. **Immutable Audit Trail**: All grant/revoke events logged on-chain
4. **Cannot Revoke Owner**: Built-in safeguard prevents owner lockout
5. **All-or-Nothing**: Simplifies security model (no partial access)

## Related Documentation

- **User Flow**: [Manage Access](../../user-flows/iot-provider/manage-access.md)
- **Smart Contract**: `smart-contract/iot_data_management/sources/registry.move` (grant/revoke functions)
- **Frontend Implementation**: `vercel-app/src/helpers/sui/manage-device-access.ts`
- **SEAL Integration**: [Decrypt Batch Data](../data-consumer/decrypt-batch-data.md)

## Master's Thesis Context

This sequence diagram demonstrates:
1. **Programmable Access Control**: On-chain whitelist enforced by SEAL policy
2. **Real-Time Updates**: Access changes take effect immediately
3. **Blockchain Audit Trail**: All access grants/revokes logged as events
4. **Owner-Centric Security**: Device owner has full control over data access
5. **SEAL Integration**: Whitelist verification before threshold decryption
