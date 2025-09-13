# Sui Blockchain Network - Container Diagram

```mermaid
C4Container
    title Container diagram for Sui Blockchain Network

    System(iot_device_network, "IoT Device Network", "Submits Merkle proofs", $tags="v1.0")
    System(iot_sui_platform, "IoT Sui Platform", "Queries blockchain data", $tags="v1.0")

    Container_Boundary(c1, "Sui Blockchain Network") {
        Container_Ext(sui_fullnode, "Sui Fullnode", "Blockchain Node", "Processes transactions, maintains state, communicates with external systems")
        Container_Ext(sui_validator, "Sui Validator", "Consensus Node", "Validates transactions and participates in consensus")
    }

    Rel(iot_device_network, sui_fullnode, "Submit Merkle proofs", "JSON-RPC/HTTPS")
    Rel(iot_sui_platform, sui_fullnode, "Submit TX, receive results, read blockchain", "JSON-RPC/HTTPS")

    Rel(sui_fullnode, sui_validator, "Broadcast transactions", "Consensus Protocol")

    UpdateRelStyle(iot_device_network, sui_fullnode, $offsetY="-40")
    UpdateRelStyle(iot_sui_platform, sui_fullnode, $offsetY="-20")
    UpdateRelStyle(sui_fullnode, sui_validator, $offsetX="20")
    UpdateRelStyle(sui_validator, sui_blockchain, $offsetY="30")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```
