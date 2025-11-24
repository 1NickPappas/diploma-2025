# Sui Smart Contracts - Component Diagram

```mermaid
C4Component
    title Component diagram for Sui Blockchain - Move Smart Contracts

    Person(iot_provider, "IoT Provider", "Device owner managing access")
    Person(data_consumer, "Data Consumer", "Data access requester")
    Container(web_app, "Web Application", "Next.js", "Serverless Web3 dApp")
    System_Ext(seal_key_servers, "SEAL Key Servers", "2-of-3 threshold key management")
    Container_Ext(sui_fullnode, "Sui Fullnode", "Blockchain Node", "Executes Move smart contracts")

    Container_Boundary(smart_contracts, "Move Smart Contracts (iot_data_management)") {
        Boundary(registry_module, "Registry Module") {
            Component(add_device, "add_device", "Move Entry Function", "Create DeviceHistory and Whitelist objects")
            Component(submit_data, "submit_device_data", "Move Entry Function", "Store encrypted batch, update cumulative Merkle root")
            Component(grant_access, "grant_device_access", "Move Entry Function", "Add user to Whitelist allowed_users")
            Component(revoke_access, "revoke_device_access", "Move Entry Function", "Remove user from Whitelist allowed_users")
            Component(seal_approve, "seal_approve", "Move Function", "Validate user in whitelist for SEAL decryption")
        }

        Boundary(on_chain_objects, "On-Chain Objects") {
            Component(device_history, "DeviceHistory", "Move Object", "Stores merkle_root, batch_index, last_update_timestamp, owner")
            Component(whitelist, "Whitelist", "Dynamic Field", "Contains allowed_users VecSet for access control")
            Component(encrypted_batch, "EncryptedBatch", "Dynamic Field", "Encrypted batches keyed by timestamp")
        }
    }

    Rel(web_app, add_device, "Register device with wallet signature", "moveCall via SDK")
    Rel(web_app, submit_data, "Submit encrypted batch", "moveCall via SDK")
    Rel(web_app, grant_access, "Add user to whitelist", "moveCall via SDK")
    Rel(web_app, revoke_access, "Remove user from whitelist", "moveCall via SDK")

    Rel(seal_key_servers, seal_approve, "Validate access before decryption", "moveCall via SDK")

    Rel(add_device, device_history, "Create with empty merkle_root", "Move execution")
    Rel(add_device, whitelist, "Initialize with owner", "Move execution")
    Rel(submit_data, device_history, "Update merkle_root and batch_index", "Move execution")
    Rel(submit_data, encrypted_batch, "Store as dynamic field", "Move execution")
    Rel(grant_access, whitelist, "Insert user to allowed_users", "Move execution")
    Rel(revoke_access, whitelist, "Remove user from allowed_users", "Move execution")
    Rel(seal_approve, whitelist, "Check user in allowed_users", "Move execution")

    Rel_Back(iot_provider, add_device, "Register device", "Web UI")
    Rel_Back(iot_provider, grant_access, "Grant access", "Web UI")
    Rel_Back(data_consumer, seal_approve, "Verified for decryption", "Via SEAL")

    UpdateRelStyle(web_app, add_device, $offsetX="80", $offsetY="-30")
    UpdateRelStyle(seal_key_servers, seal_approve, $offsetY="-40")
```