# @safe-global/relay-kit

## 6.1.7

### Patch Changes

- a2052a4: chore: add Zero (zero), ENI Network (eni-network) and Elysium (elysium) chain support and bump safe-deployments and safe-modules-deployments
- Updated dependencies [a2052a4]
  - @safe-global/protocol-kit@8.0.13

## 6.1.6

### Patch Changes

- chore: add GenLayer Testnet (genlayer-testnets) chain support and bump safe-deployments and safe-modules-deployments
- Updated dependencies
  - @safe-global/protocol-kit@8.0.12

## 6.1.5

### Patch Changes

- 0306511: chore: add Whitechain (wbt) chain support and bump safe-deployments and safe-modules-deployments
- Updated dependencies [0306511]
  - @safe-global/protocol-kit@8.0.11

## 6.1.4

### Patch Changes

- Republish: 8.0.9 / 6.1.3 shipped unresolved `workspace:^` dependency ranges
- Updated dependencies
  - @safe-global/protocol-kit@8.0.10

## 6.1.3

### Patch Changes

- 3c25d33: chore: add GenLayer (genlayer) chain support and bump safe-deployments and safe-modules-deployments
- Updated dependencies [3c25d33]
  - @safe-global/protocol-kit@8.0.9

## 6.1.2

### Patch Changes

- d0b426a: Bump @safe-global/safe-deployments and @safe-global/safe-modules-deployments to the latest versions
- Updated dependencies [d0b426a]
  - @safe-global/protocol-kit@8.0.8

## 6.1.1

### Patch Changes

- c754070: Add Mizuhiki (mizuhiki), ADI Testnet (adi-testnet) and Zenith EVM Testnet (zenith-evm-testnet) chain support and bump safe-deployments and safe-modules-deployments
- Updated dependencies [c754070]
  - @safe-global/protocol-kit@8.0.7

## 6.1.0

### Minor Changes

- 230c3ae: Deprecate the Gelato relay integration. `GelatoRelayPack` will be removed in the next major version of `@safe-global/relay-kit`.
  - `GelatoRelayPack` and the `GelatoOptions`, `GelatoEstimateFeeProps`, `GelatoEstimateFeeResult`, `GelatoCreateTransactionProps` and `GelatoExecuteTransactionProps` types are now marked `@deprecated`.
  - The `GelatoRelayPack` constructor logs a deprecation notice through `console.warn` once per process. Nothing throws and no behavior changes, so existing code keeps working.
  - Migrate to `Safe4337Pack`, which supports both sponsored and ERC-20-paid transaction execution: https://docs.safe.global/sdk/relay-kit/guides/gelato-relay

## 6.0.5

### Patch Changes

- da2a340: chore: add Gravity (grav) chain support and bump `@safe-global/safe-deployments` and `@safe-global/safe-modules-deployments` to the latest versions
- Updated dependencies [da2a340]
- Updated dependencies [4aaa5d2]
  - @safe-global/protocol-kit@8.0.5

## 6.0.4

### Patch Changes

- c265183: Add Whitechain Sepolia (wch-sepolia) chain support and bump @safe-global/safe-deployments and @safe-global/safe-modules-deployments to the latest versions
- Updated dependencies [c265183]
  - @safe-global/protocol-kit@8.0.4

## 6.0.3

### Patch Changes

- 9e74bd4: chore: add botchain (bot) chain support and bump safe-deployments and safe-modules-deployments
- Updated dependencies [9e74bd4]
  - @safe-global/protocol-kit@8.0.3

## 6.0.2

### Patch Changes

- Bump @safe-global/safe-deployments and @safe-global/safe-modules-deployments to the latest versions
- Updated dependencies
  - @safe-global/protocol-kit@8.0.2

## 6.0.1

### Patch Changes

- deploy resolving pnpm workspace
- Updated dependencies
  - @safe-global/protocol-kit@8.0.1
  - @safe-global/types-kit@4.0.1

## 6.0.0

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
