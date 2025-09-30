#[test_only]
module iot_data_management::device_data_tests;

use iot_data_management::device_data::{Self};
use sui::test_scenario::{Self as ts};

const OWNER: address = @0xA;
const NEW_OWNER: address = @0xB;

#[test]
fun test_create_device_data() {
    let device_data = device_data::new(0, OWNER);

    assert!(device_data::last_index(&device_data) == 0, 0);
    assert!(device_data::current_owner(&device_data) == OWNER, 1);
}

#[test]
fun test_getters() {
    let device_data = device_data::new(42, OWNER);

    assert!(device_data::last_index(&device_data) == 42, 0);
    assert!(device_data::current_owner(&device_data) == OWNER, 1);
}

#[test]
fun test_set_last_index() {
    let mut device_data = device_data::new(0, OWNER);

    device_data::set_last_index(&mut device_data, 100);
    assert!(device_data::last_index(&device_data) == 100, 0);
}

#[test]
fun test_set_current_owner() {
    let mut device_data = device_data::new(0, OWNER);

    device_data::set_current_owner(&mut device_data, NEW_OWNER);
    assert!(device_data::current_owner(&device_data) == NEW_OWNER, 0);
}

#[test]
fun test_increment_last_index() {
    let mut device_data = device_data::new(0, OWNER);

    device_data::increment_last_index(&mut device_data);
    assert!(device_data::last_index(&device_data) == 1, 0);

    device_data::increment_last_index(&mut device_data);
    assert!(device_data::last_index(&device_data) == 2, 1);

    device_data::increment_last_index(&mut device_data);
    assert!(device_data::last_index(&device_data) == 3, 2);
}

#[test]
fun test_multiple_operations() {
    let mut device_data = device_data::new(10, OWNER);

    assert!(device_data::last_index(&device_data) == 10, 0);
    assert!(device_data::current_owner(&device_data) == OWNER, 1);

    device_data::increment_last_index(&mut device_data);
    assert!(device_data::last_index(&device_data) == 11, 2);

    device_data::set_current_owner(&mut device_data, NEW_OWNER);
    assert!(device_data::current_owner(&device_data) == NEW_OWNER, 3);

    device_data::set_last_index(&mut device_data, 50);
    assert!(device_data::last_index(&device_data) == 50, 4);
}