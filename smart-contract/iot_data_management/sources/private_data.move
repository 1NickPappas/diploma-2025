// Copyright (c), Mysten Labs, Inc.
// SPDX-License-Identifier: Apache-2.0

/// Owner private data pattern:
/// - Anyone can encrypt any data and store it encrypted as a Sui object.
/// - The owner of the Sui object can always decrypt the data.
///
/// Use cases that can be built on top of this: personal key storage, private NFTs.
///
/// This pattern does NOT implement versioning, please see other patterns for
/// examples of versioning.
///
module iot_data_management::private_data;

use iot_data_management::access_data_ticket::AccessDataTicket;
use iot_data_management::registry::{Self, Registry};
use sui::clock::Clock;

const ENoAccess: u64 = 77;
const EDeviceNotRegistered: u64 = 78;

public struct PrivateData has key {
    id: UID,
    index: u64,
    creator: address,
    nonce: vector<u8>,
    data: vector<u8>,
}

/// The encryption key id is [pkg id][creator address][random nonce]
/// - The creator address is used to ensure that only the creator can create an object for that key id
///   (otherwise, others can try to frontrun and create an object for the same key id).
/// - The random nonce is used to ensure that the key id is unique even if the object is transferred to
///   another user.
/// - A single user can create unlimited number of key ids, simply by using different nonces.
fun compute_key_id(sender: address, nonce: vector<u8>): vector<u8> {
    let mut blob = sender.to_bytes();
    blob.append(nonce);
    blob
}

/// Store an encrypted data that was encrypted using the above key id.
public fun store(
    registry: &mut Registry,
    nonce: vector<u8>,
    data: vector<u8>,
    ctx: &mut TxContext,
): PrivateData {
    let device_address = ctx.sender();

    // Check if device is registered
    assert!(registry.is_device_registered(device_address), EDeviceNotRegistered);

    // Increment and get new index
    let new_index = registry.increment_device_index(device_address);

    PrivateData {
        id: object::new(ctx),
        index: new_index,
        creator: device_address,
        nonce,
        data: data,
    }
}

// Helper function for storing and sending back to sender.
entry fun store_entry(
    registry: &mut Registry,
    nonce: vector<u8>,
    data: vector<u8>,
    ctx: &mut TxContext,
) {
    transfer::share_object(store(registry, nonce, data, ctx));
}

//////////////////////////////////////////////
/// Access control
/// key format: [pkg id][creator][nonce]
fun check_policy(id: vector<u8>, e: &PrivateData, ticket: &AccessDataTicket, clock: &Clock): bool {
    // Only owner can call this function (enforced by MoveVM)

    assert!(ticket.is_expired(clock), ENoAccess);
    assert!(ticket.for_device() == e.creator, ENoAccess);
    // Check the key id is correct.
    let key_id = compute_key_id(e.creator, e.nonce);
    key_id == id
}

entry fun seal_approve(id: vector<u8>, e: &PrivateData, ticket: &AccessDataTicket, clock: &Clock) {
    assert!(check_policy(id, e, ticket, clock), ENoAccess);
}

#[test_only]
public fun destroy(e: PrivateData) {
    let PrivateData { id, .. } = e;
    object::delete(id);
}

//TODO: fix it
// #[test]
// fun test_internal_policy() {
//     let ctx = &mut tx_context::dummy();
//     let ed = store(b"nonce", b"data", ctx);
//
//     assert!(!check_policy(b"bla", &ed), 0);
//     assert!(check_policy(compute_key_id(@0x0, b"nonce"), &ed), 0);
//     ed.destroy();
// }
