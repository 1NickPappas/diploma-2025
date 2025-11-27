/// DeviceHistory: Shared object per device that stores Merkle roots for data verification
///
/// Each IoT device gets one DeviceHistory object that tracks:
/// - Current Merkle root (cryptographic hash of a batch of sensor readings)
/// - Last update timestamp
/// - Batch index (incremental counter)
///
/// The Merkle root allows cryptographic verification of historical sensor data
/// without storing the actual data on-chain.
///
/// Uses derived objects: The DeviceHistory UID is derived from Registry ID + device address
/// This enables deterministic object discovery and parallel access.
module iot_data_management::device_history;

use sui::derived_object;
use sui::dynamic_field as df;

// === Error Codes ===

const EInvalidMerkleRoot: u64 = 1;

// === Structs ===

/// DeviceHistory: Stores Merkle verification data for a device
/// This is a shared object that anyone can read, but only the owner can update
public struct DeviceHistory has key {
    id: UID,
    device_address: address,
    merkle_root: vector<u8>,        // 32-byte Merkle root hash
    last_update_timestamp: u64,     // Unix timestamp of last update
    batch_index: u64,               // Sequential batch number
}

// === Constructor ===

/// Creates a new DeviceHistory object using derived object pattern
/// Package-only: should be called from registry module when adding a device
/// The UID is derived from registry_id + device_address for deterministic discovery
public(package) fun new(
    registry_id: &mut UID,
    device_address: address,
): DeviceHistory {
    DeviceHistory {
        id: derived_object::claim(registry_id, device_address),
        device_address,
        merkle_root: vector::empty(),
        last_update_timestamp: 0,
        batch_index: 0,
    }
}

// === Getters ===

/// Get the device address this history belongs to
public fun device_address(self: &DeviceHistory): address {
    self.device_address
}

/// Get the inner ID from the UID (package-only for verification)
public(package) fun get_id(self: &DeviceHistory): &ID {
    self.id.as_inner()
}

/// Get the current Merkle root
public fun merkle_root(self: &DeviceHistory): vector<u8> {
    self.merkle_root
}

/// Get the last update timestamp
public fun last_update_timestamp(self: &DeviceHistory): u64 {
    self.last_update_timestamp
}

/// Get the batch index
public fun batch_index(self: &DeviceHistory): u64 {
    self.batch_index
}

/// Check if a Merkle root has been set
public fun has_merkle_root(self: &DeviceHistory): bool {
    !self.merkle_root.is_empty()
}

// === Setters ===

/// Update the Merkle root with a new batch of data
/// Package-only: should be called from registry module after verifying ownership
public(package) fun update_merkle_root(
    self: &mut DeviceHistory,
    new_merkle_root: vector<u8>,
    ctx: &TxContext,
) {
    // Verify Merkle root is exactly 32 bytes (SHA-256 hash)
    assert!(new_merkle_root.length() == 32, EInvalidMerkleRoot);

    // Update the Merkle root
    self.merkle_root = new_merkle_root;
    self.last_update_timestamp = ctx.epoch_timestamp_ms();
    self.batch_index = self.batch_index + 1;
}

/// Store encrypted data as a dynamic field
/// Package-only: should be called from registry module after verifying ownership
/// Key: timestamp (u64), Value: encrypted sensor data (vector<u8>)
public(package) fun add_encrypted_data(
    self: &mut DeviceHistory,
    timestamp: u64,
    encrypted_data: vector<u8>,
) {
    // Store encrypted data as dynamic field with timestamp as key
    df::add(&mut self.id, timestamp, encrypted_data);
}

/// Check if encrypted data exists for a given timestamp
public fun has_encrypted_data(self: &DeviceHistory, timestamp: u64): bool {
    df::exists_<u64>(&self.id, timestamp)
}

/// Borrow encrypted data for a given timestamp (read-only)
public fun borrow_encrypted_data(self: &DeviceHistory, timestamp: u64): &vector<u8> {
    df::borrow<u64, vector<u8>>(&self.id, timestamp)
}

// === Helper Functions ===

/// Verify if a given Merkle root matches the stored one
/// This is a convenience function for off-chain verification
public fun verify_merkle_root(self: &DeviceHistory, root_to_verify: vector<u8>): bool {
    self.merkle_root == root_to_verify
}

/// Compute the derived DeviceHistory address for a given registry and device
/// This allows off-chain clients to know the DeviceHistory address deterministically
public fun derive_device_history_address(registry_id: ID, device_address: address): address {
    derived_object::derive_address<address>(registry_id, device_address)
}

// === Sharing Functions ===

/// Share the DeviceHistory object
/// Package-only: should be called from registry module after creation
public(package) fun share(device_history: DeviceHistory) {
    transfer::share_object(device_history);
}

// === Test-only Functions ===

#[test_only]
public fun new_for_testing(
    registry_id: &mut UID,
    device_address: address,
): DeviceHistory {
    new(registry_id, device_address)
}

#[test_only]
public fun update_merkle_root_for_testing(
    self: &mut DeviceHistory,
    new_merkle_root: vector<u8>,
    ctx: &TxContext,
) {
    update_merkle_root(self, new_merkle_root, ctx);
}

#[test_only]
public fun add_encrypted_data_for_testing(
    self: &mut DeviceHistory,
    timestamp: u64,
    encrypted_data: vector<u8>,
) {
    add_encrypted_data(self, timestamp, encrypted_data);
}

#[test_only]
public fun destroy_for_testing(self: DeviceHistory) {
    let DeviceHistory { id, device_address: _, merkle_root: _, last_update_timestamp: _, batch_index: _ } = self;
    id.delete();
}
