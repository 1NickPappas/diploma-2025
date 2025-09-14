# IoT Provider - Read Device Data Flow

```mermaid
---
title: IoT Provider Read Device Data
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  ViewData[View Device Data]
  SelectDevice[Select Device]
  RequestDecryption[Request SEAL Decryption]
  DecryptionSuccess{Decryption Successful?}
  ViewReadings[View Real-time & Historical Data]
  VerifyIntegrity[Verify Data Integrity with Merkle Proofs]
  End[End]
  Error[Access Denied]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- Yes --> ViewData
  WalletConnected -- No --> End
  ViewData --> SelectDevice
  SelectDevice --> RequestDecryption
  RequestDecryption --> DecryptionSuccess
  DecryptionSuccess -- Yes --> ViewReadings
  DecryptionSuccess -- No --> Error
  ViewReadings --> VerifyIntegrity
  VerifyIntegrity --> End
  Error --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:1px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:1px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:1px
  classDef errorAction fill:#FF4444,stroke:#333,stroke-width:1px

  class VerifyIntegrity onChainAction
  class RequestDecryption sealAction
  class ConnectWallet,ViewReadings uiAction
  class Error errorAction
```