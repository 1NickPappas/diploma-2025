# Sui Blockchain Network - Container Diagram

```mermaid
C4Container
    title Container diagram for Sui Blockchain Network

    Container(web_app, "Web Application", "Next.js", "Serverless Web3 dApp")
    Container(iot_device, "IoT Device", "Firmware", "Sensor data collection")
    System_Ext(seal_servers, "SEAL Key Servers", "Threshold decryption")

    System_Boundary(sui, "Sui Blockchain Network") {
        Container(fullnode, "Sui Fullnode", "Rust", "Processes transactions, executes Move VM")
        Container(validator, "Sui Validator", "Rust", "Mysticeti consensus protocol")
        ContainerDb(smart_contract, "iot_data_management", "Move Package", "add_device, submit_data, grant/revoke_access, seal_approve")
    }

    Rel(web_app, fullnode, "JSON-RPC", "moveCall via SDK")
    Rel(iot_device, fullnode, "JSON-RPC", "submit_device_data")
    Rel(seal_servers, fullnode, "JSON-RPC", "seal_approve dry-run")
    Rel(fullnode, smart_contract, "Execute", "Move VM")
    Rel(fullnode, validator, "Propagate", "Transaction blocks")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```
