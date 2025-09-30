module iot_data_management::access_data_ticket;

use iot_data_management::registry::Registry;
use sui::clock::Clock;

public struct AccessDataTicket has key {
    id: UID,
    owner: address,
    for_device: address,
    expire_time: u64,
}

// === Error Codes ===

const ENotDeviceOwner: u64 = 1;

// === Constructor ===

public fun new(
    owner: address,
    for_device: address,
    expire_time: u64,
    ctx: &mut TxContext,
): AccessDataTicket {
    AccessDataTicket {
        id: object::new(ctx),
        owner,
        for_device,
        expire_time,
    }
}

// === Getters ===

public fun id(ticket: &AccessDataTicket): &UID {
    &ticket.id
}

public fun owner(ticket: &AccessDataTicket): address {
    ticket.owner
}

public fun for_device(ticket: &AccessDataTicket): address {
    ticket.for_device
}

public fun expire_time(ticket: &AccessDataTicket): u64 {
    ticket.expire_time
}

public fun is_expired(ticket: &AccessDataTicket, clock: &Clock): bool {
    clock.timestamp_ms() > ticket.expire_time
}

// === Setters ===

public fun set_owner(ticket: &mut AccessDataTicket, new_owner: address) {
    ticket.owner = new_owner;
}

public fun set_expire_time(ticket: &mut AccessDataTicket, new_expire_time: u64) {
    ticket.expire_time = new_expire_time;
}

// === Transfer Functions ===

public fun send(ticket: AccessDataTicket, registry: &Registry, ctx: &TxContext) {
    let device_address = ticket.for_device;
    let caller = ctx.sender();

    // Check that the caller owns the device
    let device_owner = registry.get_device_owner(device_address);
    assert!(device_owner == caller, ENotDeviceOwner);

    let ticket_owner = ticket.owner();
    // Transfer ticket to its designated owner
    transfer::transfer(ticket, ticket_owner);
}

// === Testing Functions ===

#[test_only]
public fun destroy_for_testing(ticket: AccessDataTicket) {
    let AccessDataTicket { id, owner: _, for_device: _, expire_time: _ } = ticket;
    id.delete();
}
