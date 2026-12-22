# Guide: Integrating the Safe Core SDK

## Table of contents:

1. [Install the dependencies](#install-dependencies)
2. [Initialize the SDK’s](#initialize-sdks)
3. [Deploy a new Safe](#deploy-safe)
4. [Create a transaction](#create-transaction)
5. [Propose the transaction to the service](#propose-transaction)
6. [Get the transaction from the service](#get-transaction)
7. [Confirm/reject the transaction](#confirm-transaction)
8. [Execute the transaction](#execute-transaction)
9. [Interface checks](#interface-checks)

## <a name="install-dependencies">1. Install the dependencies</a>

To integrate the [Safe Core SDK](https://github.com/safe-global/safe-core-sdk) into your Dapp or script you will need to install these dependencies:

```
@safe-global/types-kit
@safe-global/protocol-kit
@safe-global/api-kit
```

## <a name="initialize-sdks">2. Initialize the SDK’s</a>

### Select your Ethereum `provider` and `signer`

To use our kits, you need to provide an Ethereum provider and a signer. The provider is the connection to the Ethereum network, while the signer is an account that will sign the transactions (a Safe owner). When using an injected provider like MetaMask, the signer is the account selected in the wallet.

In the examples below, you can see `provider` and `signer` properties, which represent:

- `provider`: You can provide an EIP-1193 compatible provider or an HTTP/WebSocket RPC URL.
- `signer`: This is an optional parameter. It should be the provider's address you want to use or a private key. If not set, it will try to fetch a connected account from the provider.

### Initialize the Safe API Kit

As stated in the introduction, the [Safe API Kit](https://github.com/safe-global/safe-core-sdk/tree/main/packages/api-kit) consumes the Safe services. To start using this library, create a new instance of the `SafeApiKit` class, imported from `@safe-global/api-kit`, and pass your API key. The kit has no chain: each request carries its own. The chain of a request is the `chainId` passed to the method. An EIP-3770 prefix in an address (`eth:0x…`) is only accepted together with `chainId`, and must match it; without `chainId` the addresses are plain.

```js
import SafeApiKit from '@safe-global/api-kit'

const apiKit = new SafeApiKit({ apiKey })
```

The kit exposes one client per service, with one method per endpoint:

- `apiKit.queue`: the Safe Queue Service, the off-chain queue of multisig transactions, messages and delegates.
- `apiKit.indexer`: the Safe Transaction Service, the data indexed from the chain (Safe accounts, history, transfers, tokens) and the ERC-4337 SafeOperations.
- `apiKit.decoder`: the Safe Decoder Service, transaction data decoding.

The API key is enough for chains where Safe runs its services. For those chains where Safe doesn't run a Transaction Service, or to use self-hosted services, use the `indexerUrls`, `queueServiceUrl` and `decoderServiceUrl` parameters to set the custom service endpoints, including their `/api` path. A Transaction Service indexes a single chain, so `indexerUrls` sets the URL of each chain; the other chains use the Safe hosted service. The Safe Queue Service and the Safe Decoder Service are multi-chain, so the same URL works for every chain. The API key is only sent to the Safe hosted services, never to a custom URL.

Proposals, confirmations, messages and delegates are handled by the Queue Service, and data decoding by the Decoder Service, not by the Transaction Service. A self-hosted Transaction Service alone only serves `apiKit.indexer`: `apiKit.queue` and `apiKit.decoder` need the API key or their own service URL.

```js
const apiKit = new SafeApiKit({
  indexerUrls: [{ chainId, url: 'https://indexerServiceUrl.com/api' }],
  queueServiceUrl: 'https://queueServiceUrl.com/api',
  decoderServiceUrl: 'https://decoderServiceUrl.com/api'
})
```

Each client is created the first time it is used, so only the services you use need to be configured.

```js
const apiKit = new SafeApiKit({ apiKey })

const safeInfo = await apiKit.indexer.getSafeInfo(safeAddress, { chainId: 1n })
const { results } = await apiKit.queue.getPendingTransactions([
  {
    address: safeAddress,
    chainIds: [1n]
  }
])
```

### Initialize the Protocol Kit

```js
import Safe from '@safe-global/protocol-kit'

const protocolKit = await Safe.init({ provider, signer, safeAddress })
```

There are two versions of the Safe contracts: [Safe.sol](https://github.com/safe-global/safe-contracts/blob/v1.4.1/contracts/Safe.sol) that does not trigger events in order to save gas and [SafeL2.sol](https://github.com/safe-global/safe-contracts/blob/v1.4.1/contracts/SafeL2.sol) that does, which is more appropriate for L2 networks.

By default `Safe.sol` will be only used on Ethereum Mainnet. For the rest of the networks where the Safe contracts are already deployed, the `SafeL2.sol` contract will be used unless you add the property `isL1SafeSingleton` to force the use of the `Safe.sol` contract.

```js
const protocolKit = await Safe.init({ provider, signer, safeAddress, isL1SafeSingleton: true })
```

If the Safe contracts are not deployed to your current network, the property `contractNetworks` will be required to point to the addresses of the Safe contracts previously deployed by you.

```js
import { ContractNetworksConfig, SafeProvider } from '@safe-global/protocol-kit'

const safeProvider = new SafeProvider({ provider, signer })
const chainId = await safeProvider.getChainId()
const contractNetworks: ContractNetworksConfig = {
  [chainId]: {
    safeSingletonAddress: '<SINGLETON_ADDRESS>',
    safeProxyFactoryAddress: '<PROXY_FACTORY_ADDRESS>',
    multiSendAddress: '<MULTI_SEND_ADDRESS>',
    multiSendCallOnlyAddress: '<MULTI_SEND_CALL_ONLY_ADDRESS>',
    fallbackHandlerAddress: '<FALLBACK_HANDLER_ADDRESS>',
    signMessageLibAddress: '<SIGN_MESSAGE_LIB_ADDRESS>',
    createCallAddress: '<CREATE_CALL_ADDRESS>',
    simulateTxAccessorAddress: '<SIMULATE_TX_ACCESSOR_ADDRESS>',
    safeWebAuthnSignerFactoryAddress:'<SAFE_WEB_AUTHN_SIGNER_FACTORY_ADDRESS>',
    safeSingletonAbi: '<SINGLETON_ABI>', // Optional.
    safeProxyFactoryAbi: '<PROXY_FACTORY_ABI>', // Optional.
    multiSendAbi: '<MULTI_SEND_ABI>', // Optional.
    multiSendCallOnlyAbi: '<MULTI_SEND_CALL_ONLY_ABI>', // Optional.
    fallbackHandlerAbi: '<FALLBACK_HANDLER_ABI>', // Optional.
    signMessageLibAbi: '<SIGN_MESSAGE_LIB_ABI>', // Optional.
    createCallAbi: '<CREATE_CALL_ABI>', // Optional.
    simulateTxAccessorAbi: '<SIMULATE_TX_ACCESSOR_ABI>' // Optional.
    safeWebAuthnSignerFactoryAbi: '<SAFE_WEB_AUTHN_SIGNER_FACTORY_ABI>' // Optional.
  }
}

const protocolKit = await Safe.init({ provider, signer, safeAddress, contractNetworks })
```

## <a name="deploy-safe">3. Deploy a new Safe</a>

The Protocol Kit library now simplifies the creation of new Safes by providing the `createSafeDeploymentTransaction` method. This method returns an Ethereum transaction object ready for execution, which includes the deployment of a Safe.

Here is an example of how to create a new Safe account with 3 owners and 2 required signatures:

```js
import { SafeAccountConfig } from '@safe-global/protocol-kit'

const safeAccountConfig: SafeAccountConfig = {
  owners: ['0x...', '0x...', '0x...'],
  threshold: 2
  // Additional optional parameters can be included here
}

const predictedSafe = {
  safeAccountConfig,
  safeDeploymentConfig: {
    saltNonce, // optional parameter
    safeVersion // optional parameter
  }
}

const protocolKit = await Safe.init({ provider, signer, predictedSafe })

const deploymentTransaction = await protocolKit.createSafeDeploymentTransaction()

// Execute this transaction using the Ethereum client of your choice
const txHash = await client.sendTransaction({
  to: deploymentTransaction.to,
  value: BigInt(deploymentTransaction.value),
  data: `0x${deploymentTransaction.data}`
})

```

Once you obtain the `deploymentTransaction` object, you will have an Ethereum transaction object containing the `to`, `value`, and `data` fields. You can execute this transaction using the Ethereum client of your choice. Check the [API Reference](https://github.com/safe-global/safe-core-sdk/tree/main/packages/protocol-kit#deploysafe) for more details on additional configuration parameters.

After confirming that the Safe has been deployed, await `connect({ safeAddress })` and use the returned Protocol Kit instance for subsequent reads. For direct Protocol Kit reads after deployment with `Safe4337Pack`, await `pack.protocolKit.connect({ safeAddress })` and use the returned instance. Reading a successful UserOperation receipt does not replace `pack.protocolKit`.

```js
// Execute this transaction using the Ethereum client of your choice
const txHash = await client.sendTransaction({
  to: deploymentTransaction.to,
  value: BigInt(deploymentTransaction.value),
  data: `0x${deploymentTransaction.data}`
})

console.log('Transaction hash:', txHash)

const txReceipt = await waitForTransactionReceipt(client, { hash: txHash })

// Extract the Safe address from the deployment transaction receipt
const safeAddress = getSafeAddressFromDeploymentTx(txReceipt, safeVersion)

console.log('safeAddress:', safeAddress)

const deployedProtocolKit = await protocolKit.connect({ safeAddress })

console.log('is Safe deployed:', await deployedProtocolKit.isSafeDeployed())
console.log('Safe Address:', await deployedProtocolKit.getAddress())
console.log('Safe Owners:', await deployedProtocolKit.getOwners())
console.log('Safe Threshold:', await deployedProtocolKit.getThreshold())
```

## <a name="create-transaction">4. Create a transaction</a>

The Protocol Kit supports the execution of single Safe transactions but also MultiSend transactions. We can create a transaction object by calling the method `createTransaction` in our `Safe` instance.

This method takes an array of `MetaTransactionData` objects that represent the individual transactions we want to include in our MultiSend transaction. If we want to specify some of the optional properties in our MultiSend transaction, we can pass a second argument to the method `createTransaction` with the `SafeTransactionOptionalProps` object.

When the array contains only one transaction, it is not wrapped in the MultiSend.

```js
import { SafeTransactionOptionalProps } from '@safe-global/protocol-kit'
import { MetaTransactionData } from '@safe-global/types-kit'

const transactions: MetaTransactionData[] = [
  {
    to,
    data,
    value,
    operation
  },
  {
    to,
    data,
    value,
    operation
  }
  // ...
]

const options: SafeTransactionOptionalProps = {
  safeTxGas, // Optional
  baseGas, // Optional
  gasPrice, // Optional
  gasToken, // Optional
  refundReceiver, // Optional
  nonce // Optional
}

const safeTransaction = await protocolKit.createTransaction({ transactions, options })
```

We can specify the `nonce` of our Safe transaction as long as it is not lower than the current Safe nonce. If multiple transactions are created but not executed they will share the same `nonce` if no `nonce` is specified, validating the first executed transaction and invalidating all the rest. We can prevent this by taking the pending transactions of the queue into account: the next free nonce is the one after the highest pending nonce, or the current Safe nonce when nothing is pending.

```js
const { results } = await apiKit.queue.getPendingTransactions(
  [{ address: safeAddress, chainIds: [chainId] }],
  { nonceOrder: 'desc', limit: 1 }
)
const nonce = results.length ? Number(results[0].nonce) + 1 : await protocolKit.getNonce()
```

## <a name="propose-transaction">5. Propose the transaction to the service</a>

Once we have the Safe transaction object we can share it with the other owners of the Safe so they can sign it. To send the transaction to the Safe Queue Service we need to call the method `proposeTransaction` from the `queue` client and pass an object with the properties:

- `safeAddress`: The Safe address.
- `safeTransactionData`: The `data` object inside the Safe transaction object returned from the method `createTransaction`.
- `signatures`: The signature generated by signing the Safe transaction hash with a Safe owner or delegate. The service derives the proposer from it. Several owner signatures can be provided.
- `chainId`: The chain of the Safe.
- `originName` and `originUrl`: Optional strings that allow to provide more information about the app proposing the transaction.

The service calculates the Safe transaction hash and returns the stored transaction.

```js
const safeTxHash = await protocolKit.getTransactionHash(safeTransaction)
const signature = await protocolKit.signHash(safeTxHash)
const proposedTransaction = await apiKit.queue.proposeTransaction({
  safeAddress,
  safeTransactionData: safeTransaction.data,
  signatures: signature.data,
  chainId,
  originName,
  originUrl
})
```

## <a name="get-transaction">6. Get the transaction from the service</a>

The transaction is then available on the Safe Queue Service and the owners can retrieve it by finding it in the pending transaction list, or by getting its Safe transaction hash.

Get a list of pending transactions:

```js
const pendingTxs = await apiKit.queue.getPendingTransactions([
  {
    address: safeAddress,
    chainIds: [chainId]
  }
])
```

Get a specific transaction given its Safe transaction hash:

```js
const tx = await apiKit.queue.getTransaction(safeTxHash)
```

The retrieved transaction will have this type:

```
type SafeMultisigTransactionResponse = {
  safeTxHash: string
  chainId: string
  safe: string
  nonce: string
  proposer: string | null
  proposedVia: 'UNKNOWN' | 'OWNER' | 'DELEGATE' | 'NESTED_OWNER'
  proposedBy: string | null
  to: string | null
  value: string
  data: string | null
  operation: number
  safeTxGas: string
  baseGas: string
  gasPrice: string
  gasToken: string | null
  refundReceiver: string | null
  failed: boolean | null
  notes: string | null
  originName: string | null
  originUrl: string | null
  txHash: string | null // hash of the Ethereum transaction once executed
  executor: string | null // account that executed the transaction
  created: string
  modified: string
  confirmations: [
    {
      owner: string
      signature: string
      signatureType: SignatureType
      created: string
      modified: string
    }
  ]
}
```

## <a name="confirm-transaction">7. Confirm/reject the transaction</a>

The owners of the Safe can now sign the transaction obtained from the Safe Queue Service by calling the method `signHash` from the Protocol Kit to generate the signature and by calling the method `confirmTransaction` from the `queue` client of the Safe API Kit to add the signature to the service.

```js
// transaction: SafeMultisigTransactionResponse

const hash = transaction.safeTxHash
let signature = await protocolKit.signHash(hash)
await apiKit.queue.confirmTransaction(hash, signature.data)
```

## <a name="execute-transaction">8. Execute the transaction</a>

Once there are enough confirmations in the service the transaction is ready to be executed. The account that will execute the transaction needs to retrieve it from the service with all the required signatures and call the method `executeTransaction` from the Protocol Kit.

The method `executeTransaction` accepts an instance of the class `SafeTransaction` so the transaction needs to be transformed from the type `SafeMultisigTransactionResponse`.

```js
const safeTransaction = await apiKit.queue.getTransaction(...)
const executeTxResponse = await protocolKit.executeTransaction(safeTransaction)
const receipt = executeTxResponse.transactionResponse && (await executeTxResponse.transactionResponse.wait())
```

Optionally, the `isValidTransaction` method, that returns a boolean value, could be called right before the `executeTransaction` method to check if the transaction will be executed successfully or not.

```js
const isValidTx = await protocolKit.isValidTransaction(safeTransaction)
```

Once the transaction is executed, the Safe Transaction Service indexes it from the chain. Its execution data (`executionDate`, `blockNumber`, `transactionHash`, `gasUsed`, `fee`...) and the executed history of the Safe, including the transactions executed without an off-chain proposal, are read from the `indexer` client:

```js
const executedTx = await apiKit.indexer.getTransaction(safeTxHash, { chainId })
const history = await apiKit.indexer.getMultisigTransactions(safeAddress, { chainId })
```

## <a name="interface-checks">9. Interface checks</a>

During the process of collecting the signatures/executing transactions, some useful checks can be made in the interface to display or hide a button to confirm or execute the transaction depending on the current number of confirmations, the address of accounts that confirmed the transaction and the Safe threshold:

Check if a Safe transaction is already signed by an owner:

```js
const isTransactionSignedByAddress = (
  signerAddress: string,
  transaction: SafeMultisigTransactionResponse
) => {
  const confirmation = transaction.confirmations.find(
    (confirmation) => confirmation.owner === signerAddress
  )
  return !!confirmation
}
```

Check if a Safe transaction is ready to be executed:

```js
const isTransactionExecutable = (
  safeThreshold: number,
  transaction: SafeMultisigTransactionResponse
) => {
  return transaction.confirmations.length >= safeThreshold
}
```
