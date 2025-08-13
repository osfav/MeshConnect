# MeshConnect

A blockchain-powered decentralized mesh Wi-Fi network that incentivizes users to share bandwidth, ensuring affordable, privacy-focused internet access for communities, especially in underserved areas.

---

## Overview

MeshConnect leverages Web3 to create a decentralized mesh Wi-Fi network where users earn tokens for sharing their bandwidth with others. The platform prioritizes privacy through zero-knowledge proofs and supports smart city IoT communications. It consists of four main smart contracts built with Clarity to form a secure, transparent, and incentivized ecosystem:

1. **Bandwidth Token Contract** – Issues and manages tokens for bandwidth sharing.
2. **Node Registry Contract** – Registers and verifies Wi-Fi nodes in the network.
3. **Bandwidth Sharing Contract** – Facilitates peer-to-peer bandwidth trading via smart contracts.
4. **Privacy Proof Contract** – Implements zero-knowledge proofs for secure, anonymous data usage.

---

## Features

- **Tokenized bandwidth rewards** for sharing Wi-Fi access
- **Decentralized node registry** for trusted network participation
- **Automated bandwidth trading** with smart contract agreements
- **Privacy-preserving usage** through zero-knowledge proofs
- **Scalable mesh network** for community-driven internet access
- **IoT integration** for smart city device communications

---

## Smart Contracts

### Bandwidth Token Contract
- Mint and distribute MeshConnect tokens (MCT) for bandwidth contributions
- Token transfers for peer-to-peer payments
- Staking mechanism to incentivize long-term node operation

### Node Registry Contract
- Registers Wi-Fi nodes with unique identifiers
- Verifies node uptime and bandwidth availability
- Blacklists malicious or non-compliant nodes

### Bandwidth Sharing Contract
- Automates bandwidth trading agreements between nodes
- Tracks bandwidth usage and settles payments in MCT
- Enforces quality-of-service (QoS) via oracle data

### Privacy Proof Contract
- Implements zero-knowledge proofs to anonymize user data
- Verifies bandwidth usage without exposing sensitive details
- Integrates with oracles for secure off-chain data validation

---

## Installation

1. Install [Clarinet CLI](https://docs.hiro.so/clarinet/getting-started)
2. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/meshconnect.git
   ```
3. Run tests:
   ```bash
   npm test
   ```
4. Deploy contracts:
   ```bash
   clarinet deploy
   ```

---

## Usage

Each smart contract is designed to operate independently while integrating seamlessly to power the MeshConnect network. Refer to individual contract documentation for detailed function calls, parameters, and usage examples.

---

## License

MIT License