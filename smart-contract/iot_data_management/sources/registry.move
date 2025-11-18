module iot_data_management::registry;

use iot_data_management::device_data::{Self, DeviceData};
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
    ctx: &mut TxContext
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
}

public fun increment_device_index(self: &mut Registry, device_address: address): u64 {
    assert!(self.devices.contains(device_address), EDeviceNotRegistered);

    let device_data = &mut self.devices[device_address];
    device_data::increment_last_index(device_data);
    device_data::last_index(device_data)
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
