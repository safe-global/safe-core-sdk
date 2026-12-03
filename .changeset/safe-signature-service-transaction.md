---
'@safe-global/protocol-kit': patch
---

Fix `signTransaction` with `SigningMethod.SAFE_SIGNATURE` on Safe v1.3.0 and v1.4.1 when it receives a `SafeMultisigTransactionResponse`, for example a transaction from the Safe Queue Service through `apiKit.queue`. It now signs the same pre-image as for the equivalent `SafeTransaction` instead of throwing.
