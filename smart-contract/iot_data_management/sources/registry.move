module iot_data_management::registry;

use iot_data_management::device_data::{Self, DeviceData};
use sui::table::{Self, Table};

public struct Registry has key {
    id: UID,
    devices: Table<address, DeviceData>,
    version: u64,
}
