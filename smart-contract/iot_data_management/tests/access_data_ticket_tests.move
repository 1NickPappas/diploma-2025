#[test_only]
module iot_data_management::access_data_ticket_tests;

use iot_data_management::access_data_ticket::{Self, AccessDataTicket};
use sui::clock::{Self, Clock};
use sui::test_scenario::{Self as ts, Scenario};

const OWNER: address = @0xA;
const DEVICE: address = @0xB;
const NEW_OWNER: address = @0xC;

#[test]
fun test_create_ticket() {
    let mut scenario = ts::begin(OWNER);

    let ticket = access_data_ticket::new(OWNER, DEVICE, 1000, ts::ctx(&mut scenario));

    assert!(access_data_ticket::owner(&ticket) == OWNER, 0);
    assert!(access_data_ticket::for_device(&ticket) == DEVICE, 1);
    assert!(access_data_ticket::expire_time(&ticket) == 1000, 2);

    access_data_ticket::destroy_for_testing(ticket);
    ts::end(scenario);
}

#[test]
fun test_getters() {
    let mut scenario = ts::begin(OWNER);

    let ticket = access_data_ticket::new(OWNER, DEVICE, 2000, ts::ctx(&mut scenario));

    assert!(access_data_ticket::owner(&ticket) == OWNER, 0);
    assert!(access_data_ticket::for_device(&ticket) == DEVICE, 1);
    assert!(access_data_ticket::expire_time(&ticket) == 2000, 2);

    access_data_ticket::destroy_for_testing(ticket);
    ts::end(scenario);
}

#[test]
fun test_set_owner() {
    let mut scenario = ts::begin(OWNER);

    let mut ticket = access_data_ticket::new(OWNER, DEVICE, 1000, ts::ctx(&mut scenario));

    access_data_ticket::set_owner(&mut ticket, NEW_OWNER);
    assert!(access_data_ticket::owner(&ticket) == NEW_OWNER, 0);

    access_data_ticket::destroy_for_testing(ticket);
    ts::end(scenario);
}

#[test]
fun test_set_expire_time() {
    let mut scenario = ts::begin(OWNER);

    let mut ticket = access_data_ticket::new(OWNER, DEVICE, 1000, ts::ctx(&mut scenario));

    access_data_ticket::set_expire_time(&mut ticket, 5000);
    assert!(access_data_ticket::expire_time(&ticket) == 5000, 0);

    access_data_ticket::destroy_for_testing(ticket);
    ts::end(scenario);
}

#[test]
fun test_is_expired_false() {
    let mut scenario = ts::begin(OWNER);

    let ticket = access_data_ticket::new(OWNER, DEVICE, 10000, ts::ctx(&mut scenario));
    let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
    clock.set_for_testing(5000);

    assert!(!access_data_ticket::is_expired(&ticket, &clock), 0);

    clock.destroy_for_testing();
    access_data_ticket::destroy_for_testing(ticket);
    ts::end(scenario);
}

#[test]
fun test_is_expired_true() {
    let mut scenario = ts::begin(OWNER);

    let ticket = access_data_ticket::new(OWNER, DEVICE, 5000, ts::ctx(&mut scenario));
    let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
    clock.set_for_testing(10000);

    assert!(access_data_ticket::is_expired(&ticket, &clock), 0);

    clock.destroy_for_testing();
    access_data_ticket::destroy_for_testing(ticket);
    ts::end(scenario);
}

#[test]
fun test_destroy_for_testing() {
    let mut scenario = ts::begin(OWNER);

    let ticket = access_data_ticket::new(OWNER, DEVICE, 1000, ts::ctx(&mut scenario));
    access_data_ticket::destroy_for_testing(ticket);

    ts::end(scenario);
}
