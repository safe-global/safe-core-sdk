# @safe-global/api-kit

## 6.0.0

### Major Changes

- 472afb2: Split the API Kit into one client per Safe service, with one method per endpoint, and make it multi-chain: the kit has no chain anymore, each request carries its own.

  ```ts
  // Before
  const apiKit = new SafeApiKit({ chainId: 1n, apiKey })
  await apiKit.proposeTransaction({
    safeAddress,
    safeTransactionData,
    safeTxHash,
    senderAddress,
    senderSignature
  })
  await apiKit.getSafeInfo(safeAddress)

  // After
  const apiKit = new SafeApiKit({ apiKey })
  await apiKit.queue.proposeTransaction({
    safeAddress,
    safeTransactionData,
    signatures,
    chainId: 1n
  })
  await apiKit.indexer.getSafeInfo(safeAddress, { chainId: 1n })
  ```

  The chain of a request is the `chainId` passed to the method. An EIP-3770 prefix in an address (`eth:0x…`) is only accepted together with `chainId`, and must match it; without `chainId` the addresses are plain.

  The Queue Service and the Decoder Service are new dependencies. Proposals, confirmations, messages and delegates went to the Transaction Service and now go to the Queue Service, `decodeData` goes to the Decoder Service. A self-hosted Transaction Service alone only serves `apiKit.indexer`. `apiKit.queue` and `apiKit.decoder` need the `apiKey` of the Safe hosted services or a self-hosted service in `queueServiceUrl` and `decoderServiceUrl`, and throw when accessed otherwise.
  - `apiKit.queue`: Safe Queue Service (`https://api.safe.global/queue/api`, `queueServiceUrl`), the off-chain queue: `proposeTransaction`, `getTransaction`, `getTransactions` (several Safes), `getPendingTransactions`, `getTransactionsBatch`, `getSafeTransactions`, `confirmTransaction`, `deleteTransaction`, `addMessage`, `getMessages`, `getMessage`, `confirmMessage`, `getDelegates`, `addDelegate`, `updateDelegate`, `removeDelegate`, `getServiceInfo`.
    - `chainId` is required in `proposeTransaction`, `deleteTransaction` and `addMessage`. The delegates (`addDelegate`, `updateDelegate`, `removeDelegate`) take `chainId` or `allChains: true`. The `label` of a delegate is optional, and `updateDelegate` with an empty or omitted label removes it.
    - `getSafeTransactions`, `getMessages`, `getDelegates` and `getTransactions` accept `chainId` (or `chainIds` per Safe in `getTransactions`); without it they return every chain. `getPendingTransactions` takes an array of Safes, each with its chains, `[{ address, chainIds }]`, like the service: the Safes and chains are merged in one paginated list, and there is no `chainId` in its options. The request fails as a whole when a Safe doesn't exist on one of its chains. `getTransactions` with `executed: false` is not the pending list: it also returns the transactions that were replaced by another one with the same nonce and can never be executed.
    - The requests by hash (`getTransaction`, `confirmTransaction`, `getMessage`, `confirmMessage`) don't take a chain.
    - Delegate and deletion requests sign the EIP-712 typed data of the service. Responses follow the queue schema and return addresses in EIP-55 checksum format, like the Transaction Service.
  - `apiKit.indexer`: Safe Transaction Service, the data indexed from the chain and the ERC-4337 SafeOperations: `getServiceInfo`, `getServiceSingletonsInfo`, `getSafeInfo`, `getSafeCreationInfo`, `getSafesByOwner`, `getSafesByModule`, `estimateSafeTransaction`, `getTransaction`, `getMultisigTransactions`, `getAllTransactions`, `getIncomingTransactions`, `getModuleTransactions`, `getTokenList`, `getToken` and the six SafeOperation methods.
    - Same endpoints and responses as before, but `chainId` is required in every method, as the last argument or in the options, to select the Transaction Service of the chain. An EIP-3770 prefix in the addresses must match it. `addSafeOperation` takes it in the props, or from the `SafeOperation`.
    - `getTransaction` and `getMultisigTransactions` return the multisig transactions as indexed from the chain, with their execution data (`executionDate`, `blockNumber`, `transactionHash`, `gasUsed`, `fee`...) and including the ones executed without an off-chain proposal, which the Queue Service has no record of. `getMultisigTransactions` only returns executed transactions (`executed` is no longer an option, it is always sent as `true`): use `apiKit.queue` for the off-chain queue and the pending transactions, and `apiKit.indexer` for the executed history.
  - `apiKit.decoder`: Safe Decoder Service (`https://api.safe.global/decoder/api`, `decoderServiceUrl`): `decodeData(data, to, { chainId })` (now with the `accuracy` of the decoding; without a chain, the contract is looked up on every chain), `getContracts`, `getContract`, `getServiceInfo`.

  Configuration:
  - The `chainId` of the config is removed.
  - `indexerUrls: [{ chainId, url }]` replaces `txServiceUrl`. It sets the Transaction Service URL of some chains, for example self-hosted services; the other chains use the Safe hosted service, which requires the `apiKey`. Each `chainId` is a `bigint`: convert a value read from JSON or an environment variable with `BigInt(value)`. `new SafeApiKit()` throws when a `chainId` is not a `bigint` or a chain has more than one URL.
  - The `apiKey` is only sent to the Safe hosted services. A custom URL in `indexerUrls`, `queueServiceUrl` or `decoderServiceUrl` never receives it.
  - `apiKit.getIndexerUrls()` returns the Transaction Service URL of every chain the indexer can be used with: the `indexerUrls` entries and, with an `apiKey`, the Safe hosted service of the other chains.
  - Like the Transaction Service URLs, the new `queueServiceUrl` and `decoderServiceUrl` include the `/api` path and default to the Safe hosted services, which require the `apiKey`.
  - Each client is created the first time it is used and only checks its own service, so `new SafeApiKit()` no longer throws for a service that is not configured. A missing API key or service URL throws when `apiKit.queue` or `apiKit.decoder` is accessed, or when `apiKit.indexer` sends a request for a chain without a configured service; the other clients keep working.

  Other breaking changes:
  - Every method moves under its client.
  - `proposeTransaction` takes `signatures` instead of `safeTxHash`, `senderAddress`, `senderSignature` and `origin` (`originName`, `originUrl`, `notes` and `nestedTransaction` are added) and returns the stored transaction.
  - `getNextNonce` and `getTransactionConfirmations`, which combined or derived from other calls, are removed.
  - `SafeMultisigTransactionResponse` and `SafeMultisigConfirmationResponse` (types-kit) follow the queue schema (an executed transaction has `txHash`, `failed` and `executor`); the shape indexed by the Transaction Service is now `IndexerMultisigTransactionResponse`.

- 00ab028: Drop support for Node.js 20, which reached end-of-life and does not receive the October 2026 security fixes. Every package now declares `engines: { node: ">=22.0.0" }`; consumers on Node < 22 will see install warnings (or hard failures under `engine-strict`). The SDK is developed on Node 22 and tested in CI on Node 24. There are no API or runtime behaviour changes; this release only raises the supported Node.js floor.

### Patch Changes

- feb052a: Use the native `fetch` API instead of `node-fetch`. Node.js >= 22 ships a stable global `fetch`, so the `node-fetch` dependency and its `@types/node-fetch` types are removed. `sendRequest` now calls the global `fetch` in every runtime (browsers, Node.js, workers and edge runtimes without a `window` object) and no longer picks an implementation based on `window`. Network errors thrown by `fetch` surface as the runtime's own `TypeError` instead of node-fetch's `FetchError`; HTTP error responses still throw `HttpError` as before.
- 86e392a: chore: upgrade ESLint to v10 and typescript-eslint to v8; drop unused catch bindings flagged by the new rules
- 260b0e0: Update the list of supported chains: add Whitechain (`wch`, 1875), GenLayer Bradbury Testnet (`bradbury`, 4221), Fluent Testnet (`fluent-testnet`, 20994), Zero (`zero`, 33002) and GenLayer (`genlayer`, 42424242).
- Updated dependencies [51641a0]
- Updated dependencies [4788754]
- Updated dependencies [00ab028]
- Updated dependencies [86e392a]
- Updated dependencies [260b0e0]
- Updated dependencies [472afb2]
- Updated dependencies [b4fceed]
- Updated dependencies [472afb2]
  - @safe-global/protocol-kit@9.0.0
  - @safe-global/types-kit@5.0.0

## 5.0.4

### Patch Changes

- fe3d012: Update the list of supported chains: add Morph (`morph`, 2818), ADI (`adi`, 36900) and Zenith Testnet (`zenith-testnet`, 936485), and remove Lens (`lens`, 232).
- Updated dependencies [d0b426a]
  - @safe-global/protocol-kit@8.0.8

## 5.0.3

### Patch Changes

- 2190e91: Remove the deprecated Codex chain (`codex`, 81224) from the list of supported chains.

## 5.0.2

### Patch Changes

- a58707b: Remove the deprecated Botanix chain (`btc`, 3637) from the list of supported chains.
- 17b3be5: Update the list of supported chains to match the Safe config service. Added `bot` (677), `kairos` (1001), `wch-sepolia` (1874), `robinhood` (4663), `arc` (5042) and `kaia` (8217), and removed the deprecated `zkevm` (1101).
- Updated dependencies [da2a340]
- Updated dependencies [4aaa5d2]
  - @safe-global/protocol-kit@8.0.5

## 5.0.1

### Patch Changes

- deploy resolving pnpm workspace
- Updated dependencies
  - @safe-global/protocol-kit@8.0.1
  - @safe-global/types-kit@4.0.1

## 5.0.0

### Major Changes

- 69d6047: Remove the `declare module 'abitype'` augmentations that widened `AddressType` to `string`. Consumers that relied on the widened typing will now see the default `0x${string}` `Address` type from `viem`/`abitype` and may need to add their own `abitype` register configuration or narrow address values explicitly.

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
  - @safe-global/protocol-kit@8.0.0
  - @safe-global/types-kit@4.0.0
