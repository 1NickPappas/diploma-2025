#[test_only]
module iot_data_management::registry_tests;

use iot_data_management::registry::{Self, Registry, EDeviceAlreadyRegistered, EDeviceNotRegistered, ENotDeviceOwner};
use std::string;
use sui::test_scenario::{Self as ts};

const OWNER: address = @0xA;
const DEVICE: address = @0xB;
const USER: address = @0xC;
const OTHER: address = @0xD;

#[test]
fun test_add_device() {
    let mut scenario = ts::begin(OWNER);

    let mut registry = registry::new(ts::ctx(&mut scenario));

    // Add device
    let name = string::utf8(b"Temperature Sensor");
    let sensors = vector[string::utf8(b"temp"), string::utf8(b"humidity")];
    registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));

    // Verify device is registered
    assert!(registry.is_device_registered(DEVICE), 0);
    assert!(registry.get_device_owner(DEVICE) == OWNER, 1);
    assert!(registry.get_device_name(DEVICE) == string::utf8(b"Temperature Sensor"), 2);

    let device_sensors = registry.get_device_sensors(DEVICE);
    assert!(device_sensors.length() == 2, 3);

    registry.destroy_for_testing();
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = EDeviceAlreadyRegistered)]
fun test_add_device_already_registered() {
    let mut scenario = ts::begin(OWNER);

    let mut registry = registry::new(ts::ctx(&mut scenario));

    let name = string::utf8(b"Sensor");
    let sensors = vector[string::utf8(b"temp")];

    // Add device first time
    registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));

    // Try to add same device again - should fail
    let name2 = string::utf8(b"Another Sensor");
    let sensors2 = vector[string::utf8(b"pressure")];
    registry.add_device(DEVICE, name2, sensors2, ts::ctx(&mut scenario));

    abort 1
}

#[test]
fun test_grant_access() {
    let mut scenario = ts::begin(OWNER);

    let mut registry = registry::new(ts::ctx(&mut scenario));

    let name = string::utf8(b"Sensor");
    let sensors = vector[string::utf8(b"temp")];
    registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));

    // Initially user has no access
    assert!(!registry.check_device_access(DEVICE, USER), 0);

    // Grant access
    registry.grant_device_access(DEVICE, USER, ts::ctx(&mut scenario));

    // Now user has access
    assert!(registry.check_device_access(DEVICE, USER), 1);

    registry.destroy_for_testing();
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = ENotDeviceOwner)]
fun test_grant_access_not_owner() {
    let mut scenario = ts::begin(OWNER);

    let mut registry = registry::new(ts::ctx(&mut scenario));

    let name = string::utf8(b"Sensor");
    let sensors = vector[string::utf8(b"temp")];
    registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));

    registry.share();

    // Switch to non-owner
    scenario.next_tx(OTHER);
    let mut registry = scenario.take_shared<Registry>();

    // Try to grant access as non-owner - should fail
    registry.grant_device_access(DEVICE, USER, ts::ctx(&mut scenario));

    abort 1
}

#[test]
fun test_revoke_access() {
    let mut scenario = ts::begin(OWNER);

    let mut registry = registry::new(ts::ctx(&mut scenario));

    let name = string::utf8(b"Sensor");
    let sensors = vector[string::utf8(b"temp")];
    registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));

    // Grant access first
    registry.grant_device_access(DEVICE, USER, ts::ctx(&mut scenario));
    assert!(registry.check_device_access(DEVICE, USER), 0);

    // Revoke access
    registry.revoke_device_access(DEVICE, USER, ts::ctx(&mut scenario));
    assert!(!registry.check_device_access(DEVICE, USER), 1);

    registry.destroy_for_testing();
    ts::end(scenario);
}

#[test]
fun test_check_device_access_unregistered() {
    let mut scenario = ts::begin(OWNER);

    let registry = registry::new(ts::ctx(&mut scenario));

    // Check access for unregistered device should return false
    assert!(!registry.check_device_access(DEVICE, USER), 0);

    registry.destroy_for_testing();
    ts::end(scenario);
}

#[test]
fun test_is_device_registered() {
    let mut scenario = ts::begin(OWNER);

    let mut registry = registry::new(ts::ctx(&mut scenario));

    // Not registered initially
    assert!(!registry.is_device_registered(DEVICE), 0);

    let name = string::utf8(b"Sensor");
    let sensors = vector[string::utf8(b"temp")];
    registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));

    // Now registered
    assert!(registry.is_device_registered(DEVICE), 1);

    registry.destroy_for_testing();
    ts::end(scenario);
}

#[test]
fun test_version() {
    let mut scenario = ts::begin(OWNER);

    let registry = registry::new(ts::ctx(&mut scenario));

    // Initial version is 0
    assert!(registry.version() == 0, 0);

    registry.destroy_for_testing();
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = EDeviceNotRegistered)]
fun test_get_device_owner_not_registered() {
    let mut scenario = ts::begin(OWNER);

    let registry = registry::new(ts::ctx(&mut scenario));

    // Try to get owner of unregistered device - should fail
    let _ = registry.get_device_owner(DEVICE);

    abort 1
}
