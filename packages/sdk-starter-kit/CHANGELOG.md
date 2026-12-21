# @safe-global/sdk-starter-kit

## 5.0.0

### Major Changes

- 00ab028: Drop support for Node.js 20, which reached end-of-life and does not receive the October 2026 security fixes. Every package now declares `engines: { node: ">=22.0.0" }`; consumers on Node < 22 will see install warnings (or hard failures under `engine-strict`). The SDK is developed on Node 22 and tested in CI on Node 24. There are no API or runtime behaviour changes; this release only raises the supported Node.js floor.
- 472afb2: Use the new API Kit clients: the transaction and message flows go through `apiKit.queue` (Safe Queue Service) and the SafeOperations through `apiKit.indexer` (Safe Transaction Service).
  - `txServiceUrl` is replaced by `indexerUrls` in the `createSafeClient` config, and the optional `queueServiceUrl` and `decoderServiceUrl` are added. They are the API Kit options, passed through.
  - `confirm` checks the threshold of the Safe on-chain to decide whether the transaction can be executed, and reports the transaction as executed when the queue service returns its `txHash`.
  - The transactions and messages returned by `getPendingTransactions` and `getPendingMessages` follow the Safe Queue Service schema.

### Patch Changes

- 86e392a: chore: upgrade ESLint to v10 and typescript-eslint to v8; drop unused catch bindings flagged by the new rules
- Updated dependencies [feb052a]
- Updated dependencies [472afb2]
- Updated dependencies [51641a0]
- Updated dependencies [4788754]
- Updated dependencies [00ab028]
- Updated dependencies [86e392a]
- Updated dependencies [260b0e0]
- Updated dependencies [472afb2]
- Updated dependencies [46e3c34]
- Updated dependencies [b4fceed]
- Updated dependencies [472afb2]
- Updated dependencies [260b0e0]
  - @safe-global/api-kit@6.0.0
  - @safe-global/protocol-kit@9.0.0
  - @safe-global/relay-kit@7.0.0
  - @safe-global/types-kit@5.0.0

## 4.1.1

### Patch Changes

- deploy resolving pnpm workspace
- Updated dependencies
  - @safe-global/api-kit@5.0.1
  - @safe-global/protocol-kit@8.0.1
  - @safe-global/relay-kit@6.0.1
  - @safe-global/types-kit@4.0.1

## 4.1.0

### Minor Changes

- 69d6047: Migrate the repository from Yarn v1 to pnpm 10.16+. Each package now declares `engines: { node: ">=20", pnpm: ">=10.16" }`, which tightens the supported install matrix: consumers on Node < 20 will see install warnings (or hard failures under `engine-strict`). Internal `semver` and `@types/semver` ranges were bumped to `^7.8.0` / `^7.7.1`, and `testing-kit` now declares `glob` as a direct dependency. Because pnpm no longer hoists transitive dependencies, downstream projects relying on packages that were previously reachable through the Safe SDK's hoisted tree must now declare them explicitly.

### Patch Changes

- 614242e: Upgrade `viem` from `2.21.8` to `2.52.2` and keep `chainId` as a `bigint` end-to-end.
  - The EIP-712 hashing helpers (`calculateSafeTransactionHash`, `calculateSafeMessageHash`, `preimageSafe*`), the signing path (`SafeProvider`/`generateTypedData`), the relay-kit Safe4337 SafeOperation hashing/signing, and the api-kit delegate signing no longer cast `chainId` to `number`, which lost precision for chain IDs above `Number.MAX_SAFE_INTEGER`. viem 2.23+ accepts a `bigint` `chainId` in the EIP-712 domain, so no workaround is needed.
  - **Type change (`types-kit`):** the `chainId` field on the exported `EIP712TypedDataTx.domain` (was `string`) and `EIP712TypedDataMessage.domain` (was `number`) is now `bigint`, and `TypedDataDomain.chainId` is now `number | bigint`. TypeScript consumers that read or construct these objects expecting `number`/`string` will need to adjust. Hence the `minor` bump for `types-kit` and `protocol-kit`. At runtime, `generateTypedData()` now returns `domain.chainId` as a `bigint`; consumers serializing its output with `JSON.stringify` (e.g. for `eth_signTypedData_v4`) must convert it first.
  - viem 2.52 bundles `abitype` `>=1.2`, so `abitype` is bumped to `^1.2.3` across the affected packages to match viem's version. The SDK's `AddressType: string` override (in `abitype-config.d.ts`) only governs viem's ABI types when the SDK and viem resolve the same `abitype` instance; keeping them aligned preserves the public API on plain `string`, so the address-typed surface is unchanged for consumers.
  - `protocol-kit`'s declaration build now uses `moduleResolution: "bundler"` (viem's documented requirement) so viem/`ox` resolve to their shipped declarations. This is build-internal: emitted `.d.ts` are unchanged and consumers are unaffected.

- Updated dependencies [69d6047]
- Updated dependencies [69d6047]
- Updated dependencies [5611215]
- Updated dependencies [e5aaecc]
- Updated dependencies [614242e]
  - @safe-global/api-kit@5.0.0
  - @safe-global/protocol-kit@8.0.0
  - @safe-global/relay-kit@6.0.0
  - @safe-global/types-kit@4.0.0
