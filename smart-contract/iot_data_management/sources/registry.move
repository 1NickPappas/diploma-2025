module iot_data_management::registry;

use iot_data_management::device_data::{Self, DeviceData};
use iot_data_management::device_history::{Self, DeviceHistory};
use std::string::{Self, String};
use sui::derived_object;
use sui::table::{Self, Table};
use sui::vec_set::{Self, VecSet};

public struct Registry has key {
    id: UID,
    devices: Table<address, DeviceData>,
    owners: Table<address, VecSet<address>>,
    version: u64,
}

// === Error Codes ===

const EDeviceAlreadyRegistered: u64 = 1;
const EDeviceNotRegistered: u64 = 2;
const ENotDeviceOwner: u64 = 3;
const ENoAccess: u64 = 4;

// === Constructor ===

public(package) fun new(ctx: &mut TxContext): Registry {
    Registry {
        id: object::new(ctx),
        devices: table::new(ctx),
        owners: table::new(ctx),
        version: 0,
    }
}

// === Getters ===

public fun version(registry: &Registry): u64 {
    registry.version
}

public fun is_device_registered(registry: &Registry, device_address: address): bool {
    registry.devices.contains(device_address)
}

public fun get_device_last_index(registry: &Registry, device_address: address): u64 {
    assert!(registry.devices.contains(device_address), EDeviceNotRegistered);
    let device_data = &registry.devices[device_address];
    device_data::last_index(device_data)
}

public fun get_device_owner(registry: &Registry, device_address: address): address {
    assert!(registry.devices.contains(device_address), EDeviceNotRegistered);
    let device_data = &registry.devices[device_address];
    device_data::current_owner(device_data)
}

public fun get_device_name(registry: &Registry, device_address: address): String {
    assert!(registry.devices.contains(device_address), EDeviceNotRegistered);
    let device_data = &registry.devices[device_address];
    device_data::name(device_data)
}

public fun get_device_sensors(registry: &Registry, device_address: address): vector<String> {
    assert!(registry.devices.contains(device_address), EDeviceNotRegistered);
    let device_data = &registry.devices[device_address];
    device_data::sensors(device_data)
}

// === Device Management ===

public fun add_device(
    self: &mut Registry,
    device_address: address,
    name: String,
    sensors: vector<String>,
    ctx: &mut TxContext,
) {
    assert!(!self.devices.contains(device_address), EDeviceAlreadyRegistered);

    let caller = ctx.sender();
    let device_data = device_data::new(0, caller, name, sensors);
    self.devices.add(device_address, device_data);

    // Update owners table
    if (!self.owners.contains(caller)) {
        self.owners.add(caller, vec_set::empty());
    };

    let owner_devices = &mut self.owners[caller];
    owner_devices.insert(device_address);

    // Create and share DeviceHistory for this device (derived from Registry ID + device address)
    let device_history = device_history::new(&mut self.id, device_address);
    device_history::share(device_history);
}

public fun increment_device_index(self: &mut Registry, device_address: address): u64 {
    assert!(self.devices.contains(device_address), EDeviceNotRegistered);

    let device_data = &mut self.devices[device_address];
    device_data::increment_last_index(device_data);
    device_data::last_index(device_data)
}

// === Access Control ===

public fun grant_device_access(
    self: &mut Registry,
    device_address: address,
    user: address,
    ctx: &mut TxContext,
) {
    assert!(self.devices.contains(device_address), EDeviceNotRegistered);

    let caller = ctx.sender();
    let device_data = &mut self.devices[device_address];

    // Only device owner can grant access
    assert!(device_data::current_owner(device_data) == caller, ENotDeviceOwner);

    device_data::grant_access(device_data, user);
}

public fun revoke_device_access(
    self: &mut Registry,
    device_address: address,
    user: address,
    ctx: &mut TxContext,
) {
    assert!(self.devices.contains(device_address), EDeviceNotRegistered);

    let caller = ctx.sender();
    let device_data = &mut self.devices[device_address];

    // Only device owner can revoke access
    assert!(device_data::current_owner(device_data) == caller, ENotDeviceOwner);

    device_data::revoke_access(device_data, user);
}

public fun check_device_access(self: &Registry, device_address: address, user: address): bool {
    if (!self.devices.contains(device_address)) {
        return false
    };

    let device_data = &self.devices[device_address];
    device_data::is_user_allowed(device_data, user)
}

// === Data Management ===

/// Submit encrypted data and update Merkle root for a device
/// Only the device itself (with its wallet) can call this function
/// Verifies that the DeviceHistory object was derived from this registry
public fun submit_device_data(
    self: &Registry,
    device_history: &mut DeviceHistory,
    timestamp: u64,
    encrypted_data: vector<u8>,
    merkle_root: vector<u8>,
    ctx: &mut TxContext,
) {
    let caller = ctx.sender();

    // Get the device address from the DeviceHistory
    let device_address = device_history::device_address(device_history);

    // Verify the device is registered
    assert!(self.devices.contains(device_address), EDeviceNotRegistered);

    // Verify caller is the device itself (device has a wallet)
    assert!(caller == device_address, ENotDeviceOwner);

    // Verify the DeviceHistory was derived from this Registry for this device
    let expected_id = derived_object::derive_address<address>(self.id.to_inner(), device_address);
    let actual_id = device_history::get_id(device_history).to_address();
    assert!(expected_id == actual_id, EDeviceNotRegistered);

    // Store encrypted data as dynamic field
    device_history::add_encrypted_data(device_history, timestamp, encrypted_data);

    // Update Merkle root
    device_history::update_merkle_root(device_history, merkle_root, ctx);
}

//////////////////////////////////////////////////////////
/// Access control
/// key format: [pkg id][whitelist id][random nonce]
/// (Alternative key format: [pkg id][creator address][random nonce] - see private_data.move)

/// All whitelisted addresses can access all IDs with the prefix of the whitelist
fun check_policy(caller: address, device: address, id: vector<u8>, registry: &Registry): bool {
    // Check if the id has the right prefix
    let prefix = registry.id.to_bytes();
    let mut i = 0;
    if (prefix.length() > id.length()) {
        return false
    };
    while (i < prefix.length()) {
        if (prefix[i] != id[i]) {
            return false
        };
        i = i + 1;
    };

    // Check if user is in the whitelist
    (registry.get_device_owner(device) == caller) || registry.check_device_access(device, caller)
}

entry fun seal_approve(id: vector<u8>, device: address, registry: &Registry, ctx: &TxContext) {
    assert!(check_policy(ctx.sender(), device, id, registry), ENoAccess);
}

// === Sharing Functions ===

public(package) fun share(registry: Registry) {
    transfer::share_object(registry);
}

// === Testing Functions ===

#[test_only]
public fun destroy_for_testing(self: Registry) {
    let Registry { id, devices, owners, version: _ } = self;
    devices.destroy_empty();
    owners.destroy_empty();
    id.delete();
}
