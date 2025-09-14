# Sui Validation - Component Diagram

```mermaid
C4Component
    title Component diagram for Sui Blockchain Network - Validation Services
    Person(iot_provider, "IoT Provider", "Device owner and data permissions manager")
    Person(data_consumer, "Data Consumer", "Pays for IoT device data access")
    Container(web_app, "Web Application", "React, Next.js", "Web interface with SEAL integration")
    System_Ext(seal_key_servers, "SEAL Key Servers", "Distributed key management servers")
    Container_Ext(sui_fullnode, "Sui Fullnode", "Blockchain Node", "Processes transactions and maintains state")

    Container_Boundary(sui_validation, "Sui Validation") {
        Boundary(smart_contracts, "Smart Contracts") {
            Component(access_policies, "Access Policies", "Move Packages", "Define IoT data access rules and SEAL permissions")
            Component(merkle_storage, "Merkle Storage", "Move Objects", "Stores IoT data Merkle roots for integrity verification")
        }
    }

    Rel(web_app, access_policies, "Submit access policy transactions", "JSON-RPC")
    Rel(web_app, merkle_storage, "Submit Merkle root transactions", "JSON-RPC")
    Rel(seal_key_servers, access_policies, "Validate access permissions", "JSON-RPC")
    Rel(access_policies, sui_fullnode, "Policy validation", "Move execution")
    Rel(merkle_storage, sui_fullnode, "Store Merkle roots", "Move execution")

    Rel_Back(iot_provider, access_policies, "Define device access policies", "Blockchain TX")
    Rel_Back(data_consumer, access_policies, "Request data access", "Blockchain TX")

    UpdateRelStyle(web_app, access_policies, $offsetX="120", $offsetY="-20")
    UpdateRelStyle(seal_key_servers, access_policies, $offsetY="-40")
    UpdateRelStyle(iot_provider, access_policies, $offsetY="40", $offsetX="100")
    UpdateRelStyle(data_consumer, access_policies, $offsetY="-30", $offsetX="80")
```