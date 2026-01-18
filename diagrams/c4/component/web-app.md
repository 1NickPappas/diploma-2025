# Web Application - Component Diagram

```mermaid
C4Component
    title Component diagram for Web Application

    Person(iot_provider, "IoT Provider", "Device owner")
    Person(data_consumer, "Data Consumer", "Data buyer")

    Container_Boundary(webapp, "Web Application [Next.js, React]") {
        Component(add_device, "Add Device Dialog", "React", "Register new IoT devices")
        Component(access_dialog, "Access Management Dialog", "React", "Grant/revoke whitelist")
        Component(batch_display, "Batch Data Display", "React", "Decrypt and display sensor data")
        Component(device_detail, "Device Detail Page", "React", "Merkle verification, sensor charts")

        Component(sui_helpers, "Sui Helpers", "TypeScript", "Transaction builders, queries")
        Component(seal_decrypt, "SEAL Decrypt Helper", "TypeScript", "Batch decryption with SessionKey")
        Component(merkle_verify, "Merkle Verify Helper", "TypeScript", "Cumulative root verification")
        Component(merkle_util, "Merkle Tree Utility", "TypeScript", "Build trees, compute roots")
        Component(crypto_util, "Crypto Utility", "TypeScript", "SHA-256 with prefixes")
    }

    System_Ext(sui_blockchain, "Sui Blockchain Network", "On-chain storage")
    System_Ext(seal_servers, "SEAL Key Servers", "Threshold decryption")

    Rel(iot_provider, add_device, "Registers devices")
    Rel(iot_provider, access_dialog, "Manages whitelist")
    Rel(data_consumer, batch_display, "Views sensor data")
    Rel(data_consumer, device_detail, "Verifies integrity")

    Rel(add_device, sui_helpers, "Creates transaction")
    Rel(access_dialog, sui_helpers, "Creates transaction")
    Rel(batch_display, sui_helpers, "Fetches batches")
    Rel(batch_display, seal_decrypt, "Decrypts data")
    Rel(device_detail, sui_helpers, "Fetches device data")
    Rel(device_detail, merkle_verify, "Verifies history")
    Rel(merkle_verify, merkle_util, "Computes roots")
    Rel(merkle_util, crypto_util, "SHA-256 hashing")

    Rel(sui_helpers, sui_blockchain, "JSON-RPC")
    Rel(seal_decrypt, seal_servers, "HTTPS")

    UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")
```
