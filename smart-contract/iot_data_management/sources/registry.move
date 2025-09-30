module iot_data_management::registry;

use iot_data_management::device_data::{Self, DeviceData};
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

// === Constructor ===

public fun new(ctx: &mut TxContext): Registry {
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

// === Device Management ===

public fun add_device(registry: &mut Registry, device_address: address, ctx: &mut TxContext) {
    assert!(!registry.devices.contains(device_address), EDeviceAlreadyRegistered);

    let caller = ctx.sender();
    let device_data = device_data::new(0, caller);
    registry.devices.add(device_address, device_data);

    // Update owners table
    if (!registry.owners.contains(caller)) {
        registry.owners.add(caller, vec_set::empty());
    };

    let owner_devices = &mut registry.owners[caller];
    owner_devices.insert(device_address);
}

// === Testing Functions ===

#[test_only]
public fun destroy_for_testing(registry: Registry) {
    let Registry { id, devices, owners, version: _ } = registry;
    devices.destroy_empty();
    owners.destroy_empty();
    id.delete();
}
