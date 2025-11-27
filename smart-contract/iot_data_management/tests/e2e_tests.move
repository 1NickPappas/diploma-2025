#[test_only]
module iot_data_management::e2e_tests;

use iot_data_management::init;
use iot_data_management::registry::{Self, Registry};
use iot_data_management::device_history;
use iot_data_management::device_history::DeviceHistory;
use std::string;
use sui::test_scenario::{Self as ts};

const OWNER: address = @0xA;
const DEVICE: address = @0xB;
const USER: address = @0xC;

#[test]
fun test_e2e_full_device_lifecycle() {
    let mut scenario = ts::begin(OWNER);

    // Step 1: Initialize package (creates and shares Registry)
    init::init_for_testing(ts::ctx(&mut scenario));

    // Step 2: Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate"), string::utf8(b"temperature")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Step 3: Grant access to USER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.grant_device_access(DEVICE, USER, ts::ctx(&mut scenario));

        // Verify access was granted
        assert!(registry.check_device_access(DEVICE, USER), 0);
        ts::return_shared(registry);
    };

    // Step 4: Submit data as DEVICE (device has its own wallet)
    scenario.next_tx(DEVICE);
    {
        let registry = scenario.take_shared<Registry>();
        let mut device_history = scenario.take_shared<DeviceHistory>();

        let timestamp: u64 = 1000000;
        let encrypted_data = b"encrypted_sensor_data";
        // Valid 32-byte merkle root
        let merkle_root = x"0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

        registry.submit_device_data(
            &mut device_history,
            timestamp,
            encrypted_data,
            merkle_root,
            ts::ctx(&mut scenario)
        );

        // Verify merkle root was updated
        assert!(device_history.has_merkle_root(), 1);
        assert!(device_history.verify_merkle_root(merkle_root), 2);
        assert!(device_history.batch_index() == 1, 3);

        ts::return_shared(registry);
        ts::return_shared(device_history);
    };

    // Step 5: Verify device data can be read
    scenario.next_tx(USER);
    {
        let registry = scenario.take_shared<Registry>();
        let device_history = scenario.take_shared<DeviceHistory>();

        // Verify device is registered
        assert!(registry.is_device_registered(DEVICE), 4);
        assert!(registry.get_device_owner(DEVICE) == OWNER, 5);

        // Verify device history
        assert!(device_history.device_address() == DEVICE, 6);
        assert!(device_history.has_encrypted_data(1000000), 7);

        ts::return_shared(registry);
        ts::return_shared(device_history);
    };

    ts::end(scenario);
}

#[test]
fun test_e2e_seal_approve_as_owner() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Owner calls seal_approve - should succeed
    scenario.next_tx(OWNER);
    {
        let registry = scenario.take_shared<Registry>();

        // Create an ID with the registry prefix
        let mut id = registry.id().to_bytes();
        // Append some random bytes for the full key
        id.append(x"0123456789abcdef");

        iot_data_management::registry::seal_approve(id, DEVICE, &registry, ts::ctx(&mut scenario));

        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
fun test_e2e_seal_approve_as_whitelisted_user() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Grant access to USER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.grant_device_access(DEVICE, USER, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Whitelisted USER calls seal_approve - should succeed
    scenario.next_tx(USER);
    {
        let registry = scenario.take_shared<Registry>();

        // Create an ID with the registry prefix
        let mut id = registry.id().to_bytes();
        id.append(x"0123456789abcdef");

        iot_data_management::registry::seal_approve(id, DEVICE, &registry, ts::ctx(&mut scenario));

        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
fun test_e2e_revoke_access_works() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Grant access to USER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.grant_device_access(DEVICE, USER, ts::ctx(&mut scenario));
        assert!(registry.check_device_access(DEVICE, USER), 0);
        ts::return_shared(registry);
    };

    // Revoke access from USER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.revoke_device_access(DEVICE, USER, ts::ctx(&mut scenario));
        // Verify access was revoked
        assert!(!registry.check_device_access(DEVICE, USER), 1);
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

// === Error Tests ===

#[test]
#[expected_failure(abort_code = registry::EDeviceAlreadyRegistered)]
fun test_e2e_add_device_already_registered() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device first time
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Try to add same device again - should fail with EDeviceAlreadyRegistered
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Another Monitor");
        let sensors = vector[string::utf8(b"temperature")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::EDeviceNotRegistered)]
fun test_e2e_grant_access_device_not_registered() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Try to grant access to unregistered device - should fail
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.grant_device_access(DEVICE, USER, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::ENotDeviceOwner)]
fun test_e2e_grant_access_not_owner() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Try to grant access as non-owner (USER) - should fail
    scenario.next_tx(USER);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.grant_device_access(DEVICE, @0xE, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::ENotDeviceOwner)]
fun test_e2e_revoke_access_not_owner() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Grant access to USER first
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.grant_device_access(DEVICE, USER, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Try to revoke access as non-owner (@0xE) - should fail
    scenario.next_tx(@0xE);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.revoke_device_access(DEVICE, USER, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::ENotDeviceOwner)]
fun test_e2e_submit_data_not_device_wallet() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Try to submit data as OWNER (not as DEVICE) - should fail
    scenario.next_tx(OWNER);
    {
        let registry = scenario.take_shared<Registry>();
        let mut device_history = scenario.take_shared<DeviceHistory>();

        let timestamp: u64 = 1000000;
        let encrypted_data = b"encrypted_sensor_data";
        let merkle_root = x"0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

        registry.submit_device_data(
            &mut device_history,
            timestamp,
            encrypted_data,
            merkle_root,
            ts::ctx(&mut scenario)
        );

        ts::return_shared(registry);
        ts::return_shared(device_history);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = device_history::EInvalidMerkleRoot)]
fun test_e2e_submit_data_invalid_merkle_root() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Submit data with invalid merkle root (not 32 bytes) - should fail
    scenario.next_tx(DEVICE);
    {
        let registry = scenario.take_shared<Registry>();
        let mut device_history = scenario.take_shared<DeviceHistory>();

        let timestamp: u64 = 1000000;
        let encrypted_data = b"encrypted_sensor_data";
        // Invalid merkle root - only 16 bytes instead of 32
        let invalid_merkle_root = x"0123456789abcdef0123456789abcdef";

        registry.submit_device_data(
            &mut device_history,
            timestamp,
            encrypted_data,
            invalid_merkle_root,
            ts::ctx(&mut scenario)
        );

        ts::return_shared(registry);
        ts::return_shared(device_history);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::ENoAccess)]
fun test_e2e_seal_approve_no_access() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Try to seal_approve as USER who is not owner and not whitelisted - should fail
    scenario.next_tx(USER);
    {
        let registry = scenario.take_shared<Registry>();

        // Create an ID with the registry prefix
        let mut id = registry.id().to_bytes();
        id.append(x"0123456789abcdef");

        registry::seal_approve(id, DEVICE, &registry, ts::ctx(&mut scenario));

        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::EDeviceNotRegistered)]
fun test_e2e_get_device_owner_not_registered() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Try to get owner of unregistered device - should fail
    scenario.next_tx(OWNER);
    {
        let registry = scenario.take_shared<Registry>();

        // This will abort with EDeviceNotRegistered
        let _ = registry.get_device_owner(DEVICE);

        ts::return_shared(registry);
    };

    ts::end(scenario);
}

// === Additional Coverage Tests ===

#[test]
#[expected_failure(abort_code = registry::ENoAccess)]
fun test_e2e_seal_approve_wrong_prefix() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device as OWNER
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Owner tries seal_approve with wrong prefix - should fail (check_policy returns false)
    scenario.next_tx(OWNER);
    {
        let registry = scenario.take_shared<Registry>();

        // Create an ID with WRONG prefix (not registry.id)
        let wrong_prefix_id = x"deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef";

        registry::seal_approve(wrong_prefix_id, DEVICE, &registry, ts::ctx(&mut scenario));

        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::EDeviceNotRegistered)]
fun test_e2e_revoke_access_device_not_registered() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Try to revoke access for unregistered device - should fail
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        registry.revoke_device_access(DEVICE, USER, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
fun test_e2e_increment_device_index() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Add device
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let name = string::utf8(b"Health Monitor");
        let sensors = vector[string::utf8(b"heart_rate")];
        registry.add_device(DEVICE, name, sensors, ts::ctx(&mut scenario));
        ts::return_shared(registry);
    };

    // Increment device index and verify
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();

        // Initial index should be 0
        assert!(registry.get_device_last_index(DEVICE) == 0, 0);

        // Increment and verify return value
        let new_index = registry.increment_device_index(DEVICE);
        assert!(new_index == 1, 1);

        // Verify get_device_last_index returns updated value
        assert!(registry.get_device_last_index(DEVICE) == 1, 2);

        // Increment again
        let new_index2 = registry.increment_device_index(DEVICE);
        assert!(new_index2 == 2, 3);

        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::EDeviceNotRegistered)]
fun test_e2e_increment_device_index_not_registered() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Try to increment index for unregistered device - should fail
    scenario.next_tx(OWNER);
    {
        let mut registry = scenario.take_shared<Registry>();
        let _ = registry.increment_device_index(DEVICE);
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::EDeviceNotRegistered)]
fun test_e2e_get_device_name_not_registered() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Try to get name for unregistered device - should fail
    scenario.next_tx(OWNER);
    {
        let registry = scenario.take_shared<Registry>();
        let _ = registry.get_device_name(DEVICE);
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::EDeviceNotRegistered)]
fun test_e2e_get_device_sensors_not_registered() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Try to get sensors for unregistered device - should fail
    scenario.next_tx(OWNER);
    {
        let registry = scenario.take_shared<Registry>();
        let _ = registry.get_device_sensors(DEVICE);
        ts::return_shared(registry);
    };

    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = registry::EDeviceNotRegistered)]
fun test_e2e_get_device_last_index_not_registered() {
    let mut scenario = ts::begin(OWNER);

    // Initialize package
    init::init_for_testing(ts::ctx(&mut scenario));

    // Try to get last index for unregistered device - should fail
    scenario.next_tx(OWNER);
    {
        let registry = scenario.take_shared<Registry>();
        let _ = registry.get_device_last_index(DEVICE);
        ts::return_shared(registry);
    };

    ts::end(scenario);
}
