#[test_only]
module iot_data_management::device_history_tests;

use iot_data_management::device_history::{Self, EInvalidMerkleRoot};

const DEVICE: address = @0xD;

#[test]
fun test_verify_merkle_root() {
    let mut ctx = tx_context::dummy();
    let mut registry_uid = object::new(&mut ctx);
    let device_addr = DEVICE;

    let mut history = device_history::new_for_testing(&mut registry_uid, device_addr);

    // Initially empty
    assert!(!history.has_merkle_root(), 0);
    assert!(history.batch_index() == 0, 1);

    // Create a 32-byte merkle root
    let merkle_root = x"0102030405060708091011121314151617181920212223242526272829303132";
    device_history::update_merkle_root_for_testing(&mut history, merkle_root, &ctx);

    // Verify it matches
    assert!(history.verify_merkle_root(merkle_root), 2);
    assert!(history.has_merkle_root(), 3);
    assert!(history.batch_index() == 1, 4);

    // Wrong root should not match
    let wrong_root = x"1102030405060708091011121314151617181920212223242526272829303132";
    assert!(!history.verify_merkle_root(wrong_root), 5);

    device_history::destroy_for_testing(history);
    registry_uid.delete();
}

#[test]
#[expected_failure(abort_code = EInvalidMerkleRoot)]
fun test_update_merkle_root_invalid_length() {
    let mut ctx = tx_context::dummy();
    let mut registry_uid = object::new(&mut ctx);
    let device_addr = DEVICE;

    let mut history = device_history::new_for_testing(&mut registry_uid, device_addr);

    // Try to set a merkle root that is not 32 bytes
    let invalid_root = x"0102030405"; // Only 5 bytes
    device_history::update_merkle_root_for_testing(&mut history, invalid_root, &ctx);

    // Should never reach here
    device_history::destroy_for_testing(history);
    registry_uid.delete();
}

#[test]
fun test_add_and_borrow_encrypted_data() {
    let mut ctx = tx_context::dummy();
    let mut registry_uid = object::new(&mut ctx);
    let device_addr = DEVICE;

    let mut history = device_history::new_for_testing(&mut registry_uid, device_addr);

    // Add encrypted data
    let timestamp = 1234567890u64;
    let encrypted_data = x"AABBCCDD";

    assert!(!history.has_encrypted_data(timestamp), 0);
    device_history::add_encrypted_data_for_testing(&mut history, timestamp, encrypted_data);
    assert!(history.has_encrypted_data(timestamp), 1);

    // Borrow and verify
    let borrowed = history.borrow_encrypted_data(timestamp);
    assert!(*borrowed == encrypted_data, 2);

    device_history::destroy_for_testing(history);
    registry_uid.delete();
}

#[test]
fun test_device_history_getters() {
    let mut ctx = tx_context::dummy();
    let mut registry_uid = object::new(&mut ctx);
    let device_addr = DEVICE;

    let history = device_history::new_for_testing(&mut registry_uid, device_addr);

    // Test getters
    assert!(history.device_address() == device_addr, 0);
    assert!(history.merkle_root() == vector::empty(), 1);
    assert!(history.last_update_timestamp() == 0, 2);
    assert!(history.batch_index() == 0, 3);
    assert!(!history.has_merkle_root(), 4);

    device_history::destroy_for_testing(history);
    registry_uid.delete();
}

#[test]
fun test_batch_index_increments() {
    let mut ctx = tx_context::dummy();
    let mut registry_uid = object::new(&mut ctx);
    let device_addr = DEVICE;

    let mut history = device_history::new_for_testing(&mut registry_uid, device_addr);

    let merkle_root = x"0102030405060708091011121314151617181920212223242526272829303132";

    assert!(history.batch_index() == 0, 0);

    device_history::update_merkle_root_for_testing(&mut history, merkle_root, &ctx);
    assert!(history.batch_index() == 1, 1);

    device_history::update_merkle_root_for_testing(&mut history, merkle_root, &ctx);
    assert!(history.batch_index() == 2, 2);

    device_history::update_merkle_root_for_testing(&mut history, merkle_root, &ctx);
    assert!(history.batch_index() == 3, 3);

    device_history::destroy_for_testing(history);
    registry_uid.delete();
}
