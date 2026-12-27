# Veil — private payments on Stellar (frontend)

Veil is a zero-knowledge shielded payment pool on **Stellar Soroban** (testnet,
Protocol 30 "Bell"). You deposit a fixed 1 XLM and get a secret note; later you —
or anyone you give the note to — withdraw 1 XLM to a fresh address. On the public
ledger the deposit and the withdrawal **cannot be linked**. The link is broken by
a Groth16 proof verified **on-chain**, not by trusting any operator.

This is the React UI. The Soroban contract, the Circom circuit, the security
write-up, and the **honest limits** live in the main repo:
**https://github.com/Veil-Protocolz/veil**

> **This is a testnet learning/portfolio project.** It is **not** compliant/KYC'd,
> **not** audited, and **not** for real funds. An earlier version claimed
> compliance via an "Association Set Provider"; that check was a no-op and has
> been removed. See the main repo's "Honest limits".

---

## How it works

1. **Deposit.** Your browser generates a secret note (`nullifier`, `secret`) and
   sends only a commitment — `Poseidon(nullifier, secret, amount)` — to the pool
   contract, with 1 XLM. The note never leaves your device. Save it.
2. **The pool records it.** The contract inserts your commitment in an on-chain
   Merkle tree and recomputes the root itself.
3. **Withdraw.** Your browser builds a Groth16 proof that your note is one of the
   leaves, without revealing which. The contract verifies it on Stellar, checks
   the nullifier was never spent, and sends 1 XLM to any address you choose.

There is **one** Merkle root, maintained on-chain. There is no compliance tree
and no server that can set a root (the v1 root oracle that made the pool
drainable has been removed).

---

## Stellar / Soroban integration

- **Network:** Stellar testnet · RPC `https://soroban-testnet.stellar.org` ·
  `Networks.TESTNET` · Protocol 30 "Bell".
- **Wallet:** [Freighter](https://www.freighter.app/) only. The UI never asks for
  a secret key; Freighter signs in the extension.
- **Pool contract (v2):**
  [`CCQ4J63HMEPULVHVG5F4NKKVBPW5HGFGYRSTGDNR3PG76EDND6GXR7FU`](https://stellar.expert/explorer/testnet/contract/CCQ4J63HMEPULVHVG5F4NKKVBPW5HGFGYRSTGDNR3PG76EDND6GXR7FU)
  (set in `src/config.js`).

Contract methods the UI uses:

```
deposit(from: Address, commitment: BytesN<32>) -> u32
withdraw(proof_a, proof_b, proof_c, root, nullifier_hash, recipient, amount)
get_root() -> BytesN<32>            // single on-chain root
get_commitments() -> Vec<BytesN<32>>
get_denomination() -> i128
is_spent(nullifier_hash) -> bool
```

Proof points use ZCash big-endian encoding: G1 = 96 bytes, G2 = 192 bytes
(imaginary part first).

---

## ZK stack

| Component | Detail |
|-----------|--------|
| Circuit | Circom 2.x · `ShieldedTransfer(20)` |
| Curve / proof | BLS12-381 · Groth16 |
| Hash | BLS-native `Poseidon255` (byte-identical to the on-chain `soroban-poseidon`) |
| On-chain verifier | soroban-sdk 30 · `bls12_381` + `poseidon` host functions |
| Merkle depth | 20 levels |
| Public signals | `[root, nullifierHash, recipient, amount]` |

The circuit artifacts the browser needs are committed under `public/circuits/`,
so there is nothing to generate before running.

---

## Run locally

```bash
npm install
npm run dev          # or: npm run build
```

Requires the Freighter wallet set to **testnet**. No environment variables or
secrets are needed.

### Project structure

```
src/
  components/
    DepositPanel.jsx   — note generation + deposit
    WithdrawPanel.jsx  — in-browser proof + withdraw
    PoolStatus.jsx     — live Merkle root & commitments
    SplashScreen.jsx   — landing screen
  proveWorker.js       — web worker that builds the Groth16 proof
  lib/poseidon.js      — Poseidon255 helpers
  config.js            — network + pool contract id
  App.jsx              — layout
```

---

## Limits

- **Testnet only**, fixed 1 XLM denomination; not audited; not for real funds.
- **Anonymity set = number of deposits** — with few deposits there is little to
  hide among; timing and the fee payer can still leak metadata.
- The circuit's trusted setup is **single-contributor** (forgeable in principle;
  a production deployment needs a multi-party ceremony). Disclosed in the main
  repo, not hidden.
