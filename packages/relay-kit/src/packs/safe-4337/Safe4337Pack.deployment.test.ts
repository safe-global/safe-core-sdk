import { encodeAbiParameters, toFunctionSelector } from 'viem'
import { Safe4337Pack } from './Safe4337Pack'
import { ENTRYPOINT_ADDRESS_V07, RPC_4337_CALLS } from './constants'
import { createBundlerClient } from './utils'

jest.mock('./utils', () => ({
  ...jest.requireActual('./utils'),
  createBundlerClient: jest.fn()
}))

describe('Safe4337Pack deployment lifecycle', () => {
  it('uses a new Protocol Kit for deployed reads after a successful receipt', async () => {
    const owner = '0x1000000000000000000000000000000000000001'
    const userOpHash = `0x${'22'.repeat(32)}`
    const deployment = { address: '', complete: false }

    const provider = {
      request: jest.fn(
        async ({
          method,
          params = []
        }: {
          method: string
          params?: readonly unknown[] | object
        }) => {
          const firstParam = Array.isArray(params) ? params[0] : undefined
          switch (method) {
            case 'eth_chainId':
              return '0x1'
            case 'eth_accounts':
              return []
            case 'eth_getCode':
              return String(firstParam).toLowerCase() === deployment.address.toLowerCase() &&
                !deployment.complete
                ? '0x'
                : '0x6000'
            case 'eth_call': {
              const { to, data } = firstParam as { to: string; data: string }
              if (data === toFunctionSelector('proxyCreationCode()')) {
                return encodeAbiParameters([{ type: 'bytes' }], ['0x60006000f3'])
              }
              expect(deployment.complete).toBe(true)
              expect(to.toLowerCase()).toBe(deployment.address.toLowerCase())
              if (data === toFunctionSelector('VERSION()')) {
                return encodeAbiParameters([{ type: 'string' }], ['1.4.1'])
              }
              if (data === toFunctionSelector('nonce()')) {
                // A nonzero value distinguishes the contract read from the predicted default.
                return encodeAbiParameters([{ type: 'uint256' }], [1n])
              }
              break
            }
          }
          throw new Error(`Unexpected execution request: ${method} ${JSON.stringify(params)}`)
        }
      )
    }

    const bundlerRequest = jest.fn(async ({ method }: { method: string }) => {
      switch (method) {
        case RPC_4337_CALLS.CHAIN_ID:
          return '0x1'
        case RPC_4337_CALLS.SUPPORTED_ENTRY_POINTS:
          return [ENTRYPOINT_ADDRESS_V07]
        case RPC_4337_CALLS.GET_USER_OPERATION_RECEIPT:
          return deployment.complete
            ? { userOpHash, sender: deployment.address, success: true }
            : null
        default:
          throw new Error(`Unexpected bundler request: ${method}`)
      }
    })
    jest.mocked(createBundlerClient).mockReturnValue({
      request: bundlerRequest
    } as unknown as ReturnType<typeof createBundlerClient>)

    const pack = await Safe4337Pack.init({
      provider,
      bundlerUrl: 'http://127.0.0.1',
      safeModulesVersion: '0.3.0',
      customContracts: {
        safeModulesSetupAddress: '0x2000000000000000000000000000000000000001',
        safe4337ModuleAddress: '0x2000000000000000000000000000000000000002'
      },
      options: { owners: [owner], threshold: 1, safeVersion: '1.4.1', saltNonce: '1024' }
    })
    const predicted = pack.protocolKit
    const safeAddress = await predicted.getAddress()
    deployment.address = safeAddress
    await expect(predicted.isSafeDeployed()).resolves.toBe(false)
    await expect(pack.getUserOperationReceipt(userOpHash)).resolves.toBeNull()
    await expect(predicted.getOwners()).resolves.toEqual([owner])
    await expect(predicted.getNonce()).resolves.toBe(0)

    deployment.complete = true
    await expect(pack.getUserOperationReceipt(userOpHash)).resolves.toMatchObject({
      userOpHash,
      sender: safeAddress,
      success: true
    })
    expect(bundlerRequest).toHaveBeenLastCalledWith({
      method: RPC_4337_CALLS.GET_USER_OPERATION_RECEIPT,
      params: [userOpHash]
    })
    expect(pack.protocolKit).toBe(predicted)
    await expect(predicted.isSafeDeployed()).resolves.toBe(true)

    const connected = await predicted.connect({ safeAddress })
    expect(connected).not.toBe(predicted)
    await expect(connected.getAddress()).resolves.toBe(safeAddress)
    await expect(connected.getNonce()).resolves.toBe(1)
    expect(pack.protocolKit).toBe(predicted)
  })
})
