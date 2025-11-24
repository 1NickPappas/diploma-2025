# Web Application - Component Diagram

```mermaid
C4Component
    title Component diagram for IoT Sui Platform - Web Application

    Person(iot_provider, "IoT Provider", "Device owner managing access")
    Person(data_consumer, "Data Consumer", "Data access requester")
    Container_Ext(sui_fullnode, "Sui Fullnode", "Blockchain Node", "Executes Move smart contracts and stores encrypted batches")
    System_Ext(seal_key_servers, "SEAL Key Servers", "2-of-3 threshold key management")

    Container_Boundary(web, "Web Application") {
        Boundary(react_components, "React Components (Next.js Pages)") {
            Component(device_mgmt, "Device Management", "React Component", "Register devices, view device list with metadata")
            Component(access_mgmt, "Access Management", "React Component", "Grant/revoke whitelist access for data consumers")
            Component(batch_display, "Batch Data Display", "React Component", "Decrypt batches, display time-series charts per sensor")
            Component(merkle_verify, "Merkle Verification", "React Component", "Verify cumulative root with green checkmark UI")
        }

        Boundary(sdk_integration, "SDK Integration Layer") {
            Component(sui_sdk, "Sui Client", "@mysten/sui", "Read on-chain objects, build and submit transactions")
            Component(dapp_kit, "dApp Kit", "@mysten/dapp-kit", "Wallet connection, sign transactions, sign personal messages")
            Component(seal_sdk, "SEAL Client", "@mysten/seal", "SessionKey management, threshold decryption requests")
        }

        Boundary(utilities, "Local Utilities") {
            Component(merkle_util, "Merkle Tree Utility", "TypeScript", "Build Merkle trees, compute roots, chain cumulative roots")
            Component(crypto_util, "Crypto Utility", "TypeScript", "SHA-256 hashing with 0x00/0x01 prefixes")
        }

        Rel(device_mgmt, dapp_kit, "Sign add_device transaction", "React hooks")
        Rel(device_mgmt, sui_sdk, "Fetch device list", "React hooks")

        Rel(access_mgmt, dapp_kit, "Sign grant/revoke transaction", "React hooks")
        Rel(access_mgmt, sui_sdk, "Fetch whitelist", "React hooks")

        Rel(batch_display, seal_sdk, "Decrypt batches with SessionKey", "React hooks")
        Rel(batch_display, sui_sdk, "Fetch encrypted batches", "React hooks")

        Rel(merkle_verify, merkle_util, "Compute cumulative root", "Direct call")
        Rel(merkle_verify, sui_sdk, "Fetch on-chain root", "React hooks")
        Rel(merkle_util, crypto_util, "SHA-256 with prefixes", "Direct call")

        Rel(dapp_kit, sui_fullnode, "Sign and execute transactions", "Sui Wallet + JSON-RPC")
        Rel(sui_sdk, sui_fullnode, "Read objects, submit transactions", "JSON-RPC/HTTPS")
        Rel(seal_sdk, seal_key_servers, "Request decryption with seal_approve", "HTTPS")
    }

    Rel_Back(iot_provider, device_mgmt, "Register device", "Web UI")
    Rel_Back(iot_provider, access_mgmt, "Manage whitelist", "Web UI")
    Rel_Back(data_consumer, batch_display, "View sensor charts", "Web UI")
    Rel_Back(data_consumer, merkle_verify, "Verify integrity", "Web UI")

    UpdateRelStyle(sui_sdk, sui_fullnode, $offsetX="-100", $offsetY="-30")
    UpdateRelStyle(dapp_kit, sui_fullnode, $offsetX="80", $offsetY="-40")
    UpdateRelStyle(seal_sdk, seal_key_servers, $offsetX="60", $offsetY="-20")
```

