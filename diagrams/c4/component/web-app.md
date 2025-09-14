# Web Application - Component Diagram

```mermaid
C4Component
    title Component diagram for IoT Sui Platform - Web Application
    Person(iot_provider, "IoT Provider", "Device owner and data permissions manager")
    Person(data_consumer, "Data Consumer", "Pays for IoT device data access")
    Container(api_app, "API Application", "Server Technology TBD", "Provides IoT data functionality via API")
    Container_Ext(sui_fullnode, "Sui Fullnode", "Blockchain Node", "Processes transactions, maintains state, communicates with external systems")
    System_Ext(seal_key_servers, "SEAL Key Servers", "Distributed key management servers")
    Container_Boundary(web, "Web Application") {
        Boundary(react_components, "React Components") {
            Component(auth_component, "Authentication Component", "React Component", "Handles wallet connection UI and user authentication")
            Component(data_viz, "Data Visualization Controller", "React Component", "Displays real-time and historical IoT data")
            Component(blockchain_verify, "Blockchain Verification Controller", "React Component", "Verifies data integrity using Merkle proofs")
        }
        Boundary(sdk_boundary, "SDK Services") {
            Component(web3_wallet, "Web3 Wallet Service", "Sui dApp Kit SDK", "Manages wallet connection and authentication via Sui wallets")
            Component(blockchain_service, "Blockchain Service", "@mysten/sui SDK", "Reads onchain data and submits transactions to fullnode")
            Component(seal_service, "SEAL Service", "@mysten/seal SDK", "Manages encryption/decryption and access control for IoT data")
        }
        Component(api_service, "API Service", "Axios", "Handles all communication with backend API")

        Rel(auth_component, web3_wallet, "Connect/disconnect wallet", "React hooks")
        Rel(web3_wallet, sui_fullnode, "Connect wallet, read onchain data", "Sui dApp Kit")
        Rel(api_service, api_app, "API calls", "JSON/HTTPS")
        Rel(blockchain_service, sui_fullnode, "Read data, submit TX", "@mysten/sui SDK")
        Rel(data_viz, api_service, "Fetch IoT data", "React hooks")
        Rel(blockchain_verify, blockchain_service, "Verify Merkle proofs", "React hooks")
        Rel(seal_service, seal_key_servers, "Request decryption keys", "HTTPS")
        Rel(data_viz, seal_service, "Decrypt IoT data", "React hooks")
        Rel(blockchain_verify, seal_service, "Access control validation", "React hooks")
    }
    Rel_Back(iot_provider, auth_component, "Connect wallet", "Web UI")
    Rel_Back(data_consumer, auth_component, "Connect wallet", "Web UI")
    Rel_Back(iot_provider, data_viz, "View device data", "Web UI")
    Rel_Back(data_consumer, data_viz, "View IoT data", "Web UI")
    Rel_Back(iot_provider, blockchain_verify, "Verify data integrity", "Web UI")
    Rel_Back(data_consumer, blockchain_verify, "Verify data integrity", "Web UI")

    UpdateRelStyle(web3_wallet, sui_fullnode, $offsetY="-40")
    UpdateRelStyle(api_service, api_app, $offsetX="140", $offsetY="10")
    UpdateRelStyle(blockchain_service, sui_fullnode, $offsetX="-140", $offsetY="-40")
    UpdateRelStyle(iot_provider, auth_component, $offsetY="60", $offsetX="90")
    UpdateRelStyle(data_consumer, auth_component, $offsetY="-40")
    UpdateRelStyle(iot_provider, data_viz, $offsetY="40", $offsetX="140")
    UpdateRelStyle(data_consumer, data_viz, $offsetY="-20", $offsetX="60")
    UpdateRelStyle(iot_provider, blockchain_verify, $offsetY="20", $offsetX="180")
    UpdateRelStyle(data_consumer, blockchain_verify, $offsetY="-60", $offsetX="120")
```

