# Data Consumer - Read Device Data Flow

```mermaid
---
title: Data Consumer Read Device Data
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  BrowseDevices[Browse Available Devices]
  SelectDevice[Select Device]
  CheckAccess{Have Access Permission?}
  RequestDecryption[Request SEAL Decryption]
  ValidateAccess[SEAL Key Servers Validate Access]
  AccessGranted{Access Granted?}
  ViewReadings[View Real-time & Historical Data]
  VerifyIntegrity[Verify Data Integrity with Merkle Proofs]
  End[End]
  AccessDenied[Access Denied - Contact Device Owner]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- Yes --> BrowseDevices
  WalletConnected -- No --> End
  BrowseDevices --> SelectDevice
  SelectDevice --> CheckAccess
  CheckAccess -- Yes --> RequestDecryption
  CheckAccess -- No --> AccessDenied
  RequestDecryption --> ValidateAccess
  ValidateAccess --> AccessGranted
  AccessGranted -- Yes --> ViewReadings
  AccessGranted -- No --> AccessDenied
  ViewReadings --> VerifyIntegrity
  VerifyIntegrity --> End
  AccessDenied --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:1px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:1px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:1px
  classDef errorAction fill:#FF4444,stroke:#333,stroke-width:1px

  class VerifyIntegrity onChainAction
  class RequestDecryption,ValidateAccess sealAction
  class ConnectWallet,BrowseDevices,ViewReadings uiAction
  class AccessDenied errorAction
```