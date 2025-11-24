# Sui Blockchain Network - Container Diagram

```mermaid
C4Container
    title Container diagram for Sui Blockchain Network

    System(iot_device, "IoT Device", "Submits encrypted batches", $tags="v1.0")
    System(iot_sui_platform, "IoT Sui Platform", "Web3 dApp with direct blockchain integration", $tags="v1.0")

    Container_Boundary(c1, "Sui Blockchain Network") {
        Container_Ext(sui_fullnode, "Sui Fullnode", "Blockchain Node", "Processes transactions, maintains state, executes Move smart contracts")
        Container_Ext(sui_validator, "Sui Validator", "Consensus Node", "Validates transactions and participates in Mysticeti consensus")
    }

    Rel(iot_device, sui_fullnode, "Submit encrypted batches with cumulative Merkle roots", "JSON-RPC/HTTPS")
    Rel(iot_sui_platform, sui_fullnode, "Read device data, submit transactions via SDK", "JSON-RPC/HTTPS")

    Rel(sui_fullnode, sui_validator, "Broadcast transactions", "Consensus Protocol")

    UpdateRelStyle(iot_device, sui_fullnode, $offsetY="-40")
    UpdateRelStyle(iot_sui_platform, sui_fullnode, $offsetY="-20")
    UpdateRelStyle(sui_fullnode, sui_validator, $offsetX="20")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```
