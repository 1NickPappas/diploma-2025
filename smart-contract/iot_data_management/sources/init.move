/// Package initialization module for EBB system setup.
///
/// Handles one-time package initialization including registry creation
/// and system-wide configuration setup. Called automatically during
/// package deployment to bootstrap the EBB infrastructure.
module iot_data_management::init;

use iot_data_management::private_data;
use iot_data_management::registry;
use sui::package;

/// One Time Witness for package initialization.
public struct INIT has drop {}

/// Package initialization function.
fun init(otw: INIT, ctx: &mut TxContext) {
    let registry = registry::new(ctx);
    registry.share();

    private_data::init_der_ref(ctx);

    let publisher = package::claim(otw, ctx);
    transfer::public_transfer(publisher, ctx.sender());
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(INIT {}, ctx);
}
