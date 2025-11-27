#[test_only]
module iot_data_management::init_tests;

use iot_data_management::init;
use iot_data_management::registry::Registry;
use sui::test_scenario::{Self as ts};
use sui::package::Publisher;

const ADMIN: address = @0xAD;

#[test]
fun test_init_creates_registry() {
    let mut scenario = ts::begin(ADMIN);

    // Call init_for_testing
    init::init_for_testing(ts::ctx(&mut scenario));

    // Advance to next transaction to see shared objects
    scenario.next_tx(ADMIN);

    // Verify Registry was created and shared
    assert!(ts::has_most_recent_shared<Registry>(), 0);

    ts::end(scenario);
}

#[test]
fun test_init_creates_publisher() {
    let mut scenario = ts::begin(ADMIN);

    // Call init_for_testing
    init::init_for_testing(ts::ctx(&mut scenario));

    // Advance to next transaction
    scenario.next_tx(ADMIN);

    // Verify Publisher was transferred to ADMIN
    assert!(ts::has_most_recent_for_address<Publisher>(ADMIN), 0);

    ts::end(scenario);
}
