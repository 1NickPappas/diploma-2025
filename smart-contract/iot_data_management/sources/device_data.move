module iot_data_management::device_data;

use std::string::String;
use sui::vec_set::{Self, VecSet};

public struct DeviceData has drop, store {
    last_index: u64,
    current_owner: address,
    name: String,
    sensors: vector<String>,
    allowed_users: VecSet<address>,
}

// === Constructor ===

public fun new(
    last_index: u64,
    current_owner: address,
    name: String,
    sensors: vector<String>
): DeviceData {
    DeviceData {
        last_index,
        current_owner,
        name,
        sensors,
        allowed_users: vec_set::empty(),
    }
}

// === Getters ===

public fun last_index(device_data: &DeviceData): u64 {
    device_data.last_index
}

public fun current_owner(device_data: &DeviceData): address {
    device_data.current_owner
}

public fun name(device_data: &DeviceData): String {
    device_data.name
}

public fun sensors(device_data: &DeviceData): vector<String> {
    device_data.sensors
}

public fun allowed_users(device_data: &DeviceData): &VecSet<address> {
    &device_data.allowed_users
}

public fun is_user_allowed(device_data: &DeviceData, user: address): bool {
    device_data.allowed_users.contains(&user)
}

// === Setters ===

public fun set_last_index(device_data: &mut DeviceData, new_last_index: u64) {
    device_data.last_index = new_last_index;
}

public fun set_current_owner(device_data: &mut DeviceData, new_current_owner: address) {
    device_data.current_owner = new_current_owner;
}

public fun increment_last_index(device_data: &mut DeviceData) {
    device_data.last_index = device_data.last_index + 1;
}

// === Access Control (Package-only) ===

public(package) fun grant_access(device_data: &mut DeviceData, user: address) {
    device_data.allowed_users.insert(user);
}

public(package) fun revoke_access(device_data: &mut DeviceData, user: address) {
    device_data.allowed_users.remove(&user);
}
