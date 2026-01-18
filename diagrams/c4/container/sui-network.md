# Sui Blockchain Network - Container Diagram

```mermaid
C4Container
    title Container diagram for Sui Blockchain Network

    System(iot_device, "IoT Device", "Submits encrypted batches")
    System(iot_sui_platform, "IoT Sui Platform", "Web3 dApp with blockchain integration")

    Container_Boundary(c1, "Sui Blockchain Network") {
        Container_Ext(sui_fullnode, "Sui Fullnode", "Blockchain Node", "Processes transactions, maintains state, executes Move smart contracts")
        Container_Ext(sui_validator, "Sui Validator", "Consensus Node", "Validates transactions, Mysticeti consensus")
    }

    Rel(iot_device, sui_fullnode, "Submit encrypted batches", "JSON-RPC")
    Rel(iot_sui_platform, sui_fullnode, "SDK calls, transactions", "JSON-RPC")
    Rel(sui_fullnode, sui_validator, "Broadcast transactions", "Consensus Protocol")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```
