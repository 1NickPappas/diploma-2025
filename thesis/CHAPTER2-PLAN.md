# Chapter 2: Related Work - Planning Document

**Status**: Planning phase (will be discarded after chapter creation)

---

## Chapter Structure

```
2. Related Work
   2.1 IoT Data Marketplaces
   2.2 Blockchain for IoT Systems
   2.3 Privacy-Preserving Technologies for IoT
   2.4 Threshold Cryptography and Key Management
   2.5 Data Integrity and Merkle Trees
   2.6 Smart Contract Platforms Comparison
       2.6.1 Ethereum Limitations for IoT
       2.6.2 Sui Blockchain Advantages
       2.6.3 Decision Rationale
   2.7 Related IoT-Blockchain-Encryption Solutions
   2.8 Summary: Research Gap and Contributions
```

---

## 2.1 IoT Data Marketplaces

### Key Points to Cover:
- Centralized IoT platforms (AWS IoT, Azure IoT Hub, Google Cloud IoT)
- Existing IoT data marketplaces (IOTA Marketplace, Ocean Protocol)
- Problems: single point of failure, trust requirements, lack of privacy
- Need for decentralization

### References Needed:
- [ ] IOTA Data Marketplace whitepaper/announcement
- [ ] Ocean Protocol whitepaper
- [ ] Survey on IoT data marketplaces
- [ ] Papers on centralized IoT security challenges
- [ ] Commercial IoT platform comparisons

### Search Terms:
- "IoT data marketplace" survey
- "data trading" IoT platforms
- "IoT data sharing" challenges
- AWS IoT security limitations

---

## 2.2 Blockchain for IoT Systems

### Key Points to Cover:
- Why blockchain for IoT? (immutability, transparency, decentralization)
- Challenges: scalability, resource constraints, energy consumption
- Existing blockchain-IoT architectures
- Limitations of current approaches

### References Already Have:
- ✅ Christidis & Devetsikiotis (2016) - "Blockchains and smart contracts for IoT"
- ✅ Dorri et al. (2017) - "Blockchain for IoT security and privacy"

### References Needed:
- [ ] "Blockchain for IoT: A Survey" (recent 2020+)
- [ ] Hyperledger Fabric IoT use cases
- [ ] IOTA Tangle architecture paper
- [ ] Performance analysis of blockchain for IoT
- [ ] Scalability challenges papers

### Search Terms:
- "blockchain IoT" survey 2023
- "distributed ledger" IoT review
- "blockchain scalability" IoT devices
- Hyperledger Fabric IoT

---

## 2.3 Privacy-Preserving Technologies for IoT

### Key Points to Cover:
- Encryption schemes: symmetric, asymmetric, IBE, ABE
- Access control mechanisms for IoT data
- Existing encrypted data sharing solutions
- Why IBE is suitable for IoT

### References Already Have:
- ✅ Boneh & Franklin (2001) - Identity-based encryption from Weil pairing

### References Needed:
- [ ] Attribute-Based Encryption (ABE) papers (Sahai & Waters)
- [ ] Proxy Re-Encryption papers
- [ ] Privacy-preserving IoT survey papers
- [ ] Comparison of encryption schemes for IoT
- [ ] Access control models for IoT

### Search Terms:
- "attribute-based encryption" IoT
- "proxy re-encryption" access control
- "privacy-preserving" IoT data sharing
- "fine-grained access control" encrypted data
- IBE vs ABE comparison

---

## 2.4 Threshold Cryptography and Key Management

### Key Points to Cover:
- Secret sharing schemes (Shamir's Secret Sharing)
- Threshold signatures and encryption
- Distributed key management
- Why threshold is better than centralized keys for IoT
- Fault tolerance benefits

### References Needed:
- [ ] Shamir, "How to Share a Secret" (1979) - FOUNDATIONAL
- [ ] Threshold cryptography survey papers
- [ ] Distributed key management for blockchain
- [ ] Byzantine fault tolerance and threshold crypto
- [ ] Practical implementations of threshold encryption

### Search Terms:
- Shamir "How to Share a Secret" 1979
- "threshold cryptography" survey
- "distributed key management" blockchain
- "threshold encryption" practical
- "secret sharing" IoT

---

## 2.5 Data Integrity and Merkle Trees

### Key Points to Cover:
- Merkle trees for data integrity verification
- Bitcoin/blockchain use of Merkle trees
- Merkle tree variants (Patricia trees, sparse Merkle trees)
- Certificate Transparency and append-only logs
- **Gap**: No prior work on cumulative Merkle chaining for IoT

### References Already Have:
- ✅ Merkle (1988) - "Digital signature based on conventional encryption"
- ✅ Nakamoto (2008) - Bitcoin whitepaper (uses Merkle trees)

### References Needed:
- [ ] Certificate Transparency papers (Google)
- [ ] Verifiable data structures papers
- [ ] Authenticated data structures survey
- [ ] Merkle tree optimization papers
- [ ] Blockchain Merkle tree usage papers

### Search Terms:
- "Certificate Transparency" Merkle tree
- "authenticated data structures" survey
- "verifiable log" append-only
- "Merkle tree" blockchain optimization
- "sparse Merkle tree"

---

## 2.6 Smart Contract Platforms Comparison ⭐ CRITICAL SECTION

### 2.6.1 Ethereum Limitations for IoT

**Key Points:**
1. **Account-based model** - Global state machine unsuitable for IoT
2. **Sequential execution** - 15 TPS bottleneck
3. **High gas costs** - $5-50/tx during congestion
4. **Storage complexity** - Mapping workarounds for nested data
5. **Latency** - 12s blocks, 15min finality
6. **EVM limitations** - Stack depth, gas limits

**Technical Details:**
```
Block time: 12 seconds
Finality: ~15 minutes (probabilistic)
Throughput: ~15 TPS
Gas cost: Variable ($0.50 - $50+)
Consensus: Gasper (PoS)
Language: Solidity
Data model: Account-based
Transaction processing: Sequential
```

### 2.6.2 Sui Blockchain Advantages

**Key Points:**
1. **Object-centric model** - Each device = Move object
2. **Parallel execution** - Mysticeti DAG consensus
3. **Low gas costs** - ~$0.001/tx consistent
4. **Dynamic fields** - Native nested structures
5. **Fast finality** - ~400ms deterministic
6. **Move safety** - Resource-oriented, memory safe

**Technical Details:**
```
Block time: N/A (object-centric)
Finality: ~400ms (deterministic)
Throughput: 100,000+ TPS (parallel)
Gas cost: ~$0.001/tx (consistent)
Consensus: Mysticeti (DAG-based)
Language: Move
Data model: Object-centric
Transaction processing: Parallel
```

### Comparison Table

| Feature | Ethereum | Sui | Winner for IoT |
|---------|----------|-----|----------------|
| Data Model | Account | Object | Sui ✅ |
| Throughput | 15 TPS | 100K+ TPS | Sui ✅ |
| Finality | 15 min | 400ms | Sui ✅ |
| Gas Cost | Variable | Fixed Low | Sui ✅ |
| Parallel TX | No | Yes | Sui ✅ |
| Storage | Mappings | Dynamic Fields | Sui ✅ |
| Language Safety | Medium | High (Move) | Sui ✅ |
| Ecosystem | Mature | Growing | Ethereum ⚖️ |

### 2.6.3 Decision Rationale

**Why Sui for This Thesis:**
1. Object model naturally represents IoT devices
2. Parallel execution critical for multiple devices
3. Low gas costs enable frequent batching (60s intervals)
4. Dynamic fields simplify whitelist + batch storage
5. Move prevents common smart contract bugs
6. Fast finality for real-time IoT applications

### References Already Have:
- ✅ Wood (2014) - Ethereum Yellow Paper

### References Needed:
- [ ] Sui whitepaper (technical)
- [ ] Mysticeti consensus paper
- [ ] Move language specification paper
- [ ] "Move: A Language with Programmable Resources"
- [ ] Sui vs Ethereum comparison papers
- [ ] Object-centric blockchain architecture papers
- [ ] DAG-based consensus papers
- [ ] Solidity security issues papers

### Search Terms:
- "Sui blockchain" whitepaper
- "Mysticeti" consensus DAG
- "Move language" resources linear types
- "object-centric" blockchain
- Ethereum scalability limitations
- "parallel transaction" processing blockchain
- Solidity vulnerabilities survey

---

## 2.7 Related IoT-Blockchain-Encryption Solutions

### Projects to Review:

#### Streamr
- **What it does**: Decentralized data streaming network
- **Strengths**: Real-time data streams, tokenized access
- **Limitations**: No threshold encryption, limited access control granularity
- **Reference needed**: Streamr whitepaper

#### IOTA
- **What it does**: IoT-focused DAG-based distributed ledger
- **Strengths**: Feeless transactions, scalable for IoT
- **Limitations**: Weak encryption model, no fine-grained access control, centralization concerns (coordinator)
- **Reference needed**: IOTA papers, Tangle papers

#### Ocean Protocol
- **What it does**: Decentralized data marketplace
- **Strengths**: Data tokens, pricing mechanisms
- **Limitations**: Not IoT-specific, no threshold encryption, Ethereum-based (expensive)
- **Reference needed**: Ocean Protocol whitepaper

#### Oasis Network
- **What it does**: Privacy-preserving blockchain layer
- **Strengths**: TEE-based confidential computing
- **Limitations**: Not IoT-specific, different privacy approach (TEE vs threshold), no Merkle chaining
- **Reference needed**: Oasis Network papers

#### IoTeX
- **What it does**: IoT-focused blockchain platform
- **Strengths**: IoT device identity, privacy
- **Limitations**: Account-based model, no threshold encryption, no cumulative Merkle chaining
- **Reference needed**: IoTeX whitepaper

#### Filecoin/IPFS for IoT
- **What it does**: Decentralized storage
- **Strengths**: Large data storage
- **Limitations**: No access control, no encryption, storage-focused not marketplace
- **Reference needed**: Filecoin papers

### References Needed:
- [ ] Streamr Network whitepaper
- [ ] IOTA Tangle papers
- [ ] Ocean Protocol whitepaper
- [ ] Oasis Network papers
- [ ] IoTeX whitepaper
- [ ] Comparison papers of blockchain IoT platforms
- [ ] Survey on blockchain data marketplaces

### Search Terms:
- Streamr Network whitepaper
- "IOTA" Tangle protocol
- "Ocean Protocol" data marketplace
- "Oasis Network" privacy blockchain
- "IoTeX" IoT blockchain
- "blockchain IoT platforms" comparison 2023

---

## 2.8 Summary: Research Gap and Contributions

### The Gap (What Nobody Else Does):

**No existing solution combines:**
1. ✅ Object-centric blockchain (Sui) for IoT device representation
2. ✅ Threshold encryption (SEAL 2-of-3) with blockchain-gated access
3. ✅ Cumulative Merkle root chaining for historical integrity
4. ✅ Serverless Web3 architecture (no backend APIs)
5. ✅ Move smart contracts for programmable access policies

### Comparison Matrix:

| Solution | Blockchain | Threshold Encryption | Merkle Chaining | IoT-Optimized | Serverless |
|----------|-----------|---------------------|----------------|---------------|------------|
| Streamr | ✅ | ❌ | ❌ | ❌ | ❌ |
| IOTA | ✅ | ❌ | ❌ | ✅ | ❌ |
| Ocean | ✅ | ❌ | ❌ | ❌ | ❌ |
| Oasis | ✅ | ❌ (TEE) | ❌ | ❌ | ❌ |
| IoTeX | ✅ | ❌ | ❌ | ✅ | ❌ |
| **This Work** | ✅ (Sui) | ✅ (SEAL) | ✅ (Novel) | ✅ | ✅ |

### Our Unique Contributions:
1. First to use Sui's object model for IoT data marketplace
2. First to integrate SEAL threshold encryption with blockchain access control
3. Novel cumulative Merkle chaining algorithm for append-only verification
4. Complete serverless Web3 architecture (no traditional backend)
5. Practical implementation with Move smart contracts

---

## Reference Collection Checklist

### High Priority (Must Have):
- [x] Shamir (1979) - Secret Sharing - FOUNDATIONAL ✅ `shamir1979secret`
- [x] Sui technical papers - CRITICAL ✅ Already have `sui2023whitepaper`
- [x] Move language papers - CRITICAL ✅ `blackshear2019move`
- [x] Mysticeti consensus - CRITICAL ✅ `mysticeti2023`
- [x] IoT-blockchain survey (recent 2020+) ✅ `mathur2023survey` (Mathur et al. 2023)
- [x] Attribute-Based Encryption survey ✅ `sahai2005fuzzy` (Sahai & Waters 2005)
- [x] Certificate Transparency papers ✅ `rfc6962` (Laurie et al. 2013)

### Medium Priority:
- [x] Streamr whitepaper ✅ `streamr2017whitepaper`
- [x] IOTA whitepaper ✅ `popov2018tangle`
- [x] Ocean whitepaper ✅ `mcconaghy2022ocean`
- [x] Oasis whitepaper ✅ `oasis2023docs`
- [x] IoTeX whitepaper ✅ `iotex2024whitepaper`
- [x] Ethereum scalability papers ✅ `buterin2020gasper` (Gasper consensus)
- [ ] Threshold cryptography survey (Shamir covers foundational work)
- [ ] Merkle tree optimization papers
- [ ] Blockchain data marketplace surveys

### Low Priority (Nice to Have):
- [ ] Specific commercial IoT platforms
- [ ] Hyperledger Fabric case studies
- [ ] TEE vs cryptographic privacy comparisons
- [ ] Gas cost analysis papers

---

## Writing Strategy

### Order of Writing:
1. **Start with 2.6** (Ethereum vs Sui) - Most important for justification
2. **Then 2.7** (Related solutions) - Shows we know the field
3. **Then 2.8** (Gap summary) - Positions our contribution
4. **Then 2.1-2.5** (Background) - Foundation for understanding
5. **Polish** - Connect sections, ensure flow

### Tone:
- Objective and factual
- Acknowledge strengths of prior work
- Clearly identify limitations (not criticize)
- Show how your work addresses the gap

### Length Target:
- Total: 8-12 pages
- Each section: 1-2 pages
- Section 2.6 (comparison): 2-3 pages (most detailed)

---

## Next Steps

1. ✅ Create this plan
2. ⏳ Search for references (Google Scholar, IEEE, ACM)
3. ⏳ Add references to references.bib
4. ⏳ Write section 2.6 (Ethereum vs Sui) first
5. ⏳ Write section 2.7 (Related solutions)
6. ⏳ Write section 2.8 (Gap summary)
7. ⏳ Write sections 2.1-2.5 (Background)
8. ⏳ Review and polish
9. ⏳ Get feedback
10. ⏳ Finalize and integrate

---

**Notes:**
- This document will be deleted after chapter is written
- Focus on finding 20-30 key references
- Prioritize recent papers (2020+) where possible
- Always cite original foundational works (Shamir 1979, Merkle 1988, etc.)
- Include both academic papers and technical whitepapers
