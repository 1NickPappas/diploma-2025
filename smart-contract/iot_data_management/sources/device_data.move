module iot_data_management::device_data;

use std::string::String;

public struct DeviceData has drop, store {
    last_index: u64,
    current_owner: address,
    name: String,
    sensors: vector<String>,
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
