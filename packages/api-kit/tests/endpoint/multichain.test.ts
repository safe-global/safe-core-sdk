import chai from 'chai'
import chaiAsPromised from 'chai-as-promised'
import sinon from 'sinon'
import sinonChai from 'sinon-chai'
import SafeApiKit from '@safe-global/api-kit/index'
import * as httpRequests from '@safe-global/api-kit/utils/httpRequests'
import {
  DEFAULT_DECODER_SERVICE_URL,
  DEFAULT_QUEUE_SERVICE_URL,
  getTransactionServiceUrl
} from '@safe-global/api-kit/utils/config'
import { SafeTransactionData } from '@safe-global/types-kit'

chai.use(chaiAsPromised)
chai.use(sinonChai)
const { expect } = chai

const apiKey = 'valid-api-key'
const mainnet = 1n
const sepolia = 11155111n
const safeAddress = '0xF8ef84392f7542576F6b9d1b140334144930Ac78'
const otherSafeAddress = '0x4103eEB76EBBcB652F8B15d3817EBFC07b664b0c'
const contractAddress = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14'
const queueUrl = `${DEFAULT_QUEUE_SERVICE_URL}/v1`
const decoderUrl = `${DEFAULT_DECODER_SERVICE_URL}/v1`
const OK = { data: { success: true } }

const safeTransactionData = {
  to: safeAddress,
  value: '0',
  data: '0x',
  operation: 0,
  safeTxGas: '0',
  baseGas: '0',
  gasPrice: '0',
  gasToken: '0x0000000000000000000000000000000000000000',
  refundReceiver: '0x0000000000000000000000000000000000000000',
  nonce: 0
} as SafeTransactionData

describe('Multi-chain requests', () => {
  let fetchData: sinon.SinonStub

  before(() => {
    fetchData = sinon.stub(httpRequests, 'sendRequest').returns(Promise.resolve(OK))
  })

  after(() => {
    sinon.restore()
  })

  afterEach(() => {
    sinon.resetHistory()
  })

  describe('chain of each request', () => {
    const apiKit = new SafeApiKit({ apiKey })

    it('should use the chainId of each request in the queue', async () => {
      await apiKit.queue.proposeTransaction({
        safeAddress,
        safeTransactionData,
        signatures: '0x01',
        chainId: mainnet
      })
      expect(fetchData).to.have.been.calledWith(
        sinon.match({
          url: `${queueUrl}/multisig-transactions`,
          body: sinon.match({ chainId: 1, safe: safeAddress })
        })
      )
    })

    it('should reject an EIP-3770 prefix that does not match the chainId of the request', async () => {
      await expect(
        apiKit.queue.proposeTransaction({
          safeAddress: `eth:${safeAddress}`,
          safeTransactionData,
          signatures: '0x01',
          chainId: sepolia
        })
      ).to.be.rejectedWith('The network prefix must match the current network')
    })

    it('should only verify an EIP-3770 prefix, never take the chain from it', async () => {
      await expect(apiKit.queue.getSafeTransactions(`eth:${safeAddress}`)).to.be.rejectedWith(
        'An EIP-3770 address requires chainId'
      )
      await expect(
        apiKit.decoder.decodeData('0x1234', `eth:${contractAddress}`)
      ).to.be.rejectedWith('An EIP-3770 address requires chainId')
      expect(fetchData).not.to.have.been.called

      await apiKit.queue.getSafeTransactions(`eth:${safeAddress}`, { chainId: mainnet })
      expect(fetchData).to.have.been.calledWith({
        url: `${queueUrl}/safes/${safeAddress}/multisig-transactions?chainId=1`,
        method: 'GET'
      })
    })

    it('should list every chain when a queue read has no chain', async () => {
      await apiKit.queue.getSafeTransactions(safeAddress)
      expect(fetchData).to.have.been.calledWith({
        url: `${queueUrl}/safes/${safeAddress}/multisig-transactions`,
        method: 'GET'
      })
    })

    it('should list the pending transactions of Safes on several chains', async () => {
      await apiKit.queue.getPendingTransactions([
        { address: safeAddress, chainIds: [mainnet] },
        { address: otherSafeAddress, chainIds: [sepolia] }
      ])
      expect(fetchData).to.have.been.calledWith({
        url: `${queueUrl}/multisig-transactions/queue?safes=${safeAddress}%3A1&safes=${otherSafeAddress}%3A11155111`,
        method: 'GET'
      })
    })

    it('should mix Safes of several chains in the transactions list', async () => {
      await apiKit.queue.getTransactions({
        safes: [
          { address: safeAddress, chainIds: [mainnet] },
          { address: otherSafeAddress, chainIds: [sepolia] }
        ],
        executed: false
      })
      expect(fetchData).to.have.been.calledWith({
        url: `${queueUrl}/multisig-transactions?safes=${safeAddress}%3A1&safes=${otherSafeAddress}%3A11155111&executed=false`,
        method: 'GET'
      })
    })

    it('should reject an EIP-3770 prefix that does not match the chainId of an indexer request', async () => {
      await expect(
        apiKit.indexer.getSafeInfo(`eth:${safeAddress}`, { chainId: sepolia })
      ).to.be.rejectedWith('The network prefix must match the current network')
    })

    it('should use the hosted indexer of the chain of each request', async () => {
      await apiKit.indexer.getSafeInfo(safeAddress, { chainId: mainnet })
      expect(fetchData).to.have.been.calledWith({
        url: `${getTransactionServiceUrl(mainnet)}/v1/safes/${safeAddress}/`,
        method: 'GET'
      })

      await apiKit.indexer.getSafeInfo(`sep:${safeAddress}`, { chainId: sepolia })
      expect(fetchData).to.have.been.calledWith({
        url: `${getTransactionServiceUrl(sepolia)}/v1/safes/${safeAddress}/`,
        method: 'GET'
      })
    })

    it('should send the chainId to the decoder only when there is one', async () => {
      await apiKit.decoder.decodeData('0x1234', contractAddress)
      expect(fetchData).to.have.been.calledWith({
        url: `${decoderUrl}/data-decoder`,
        method: 'POST',
        body: { data: '0x1234', to: contractAddress }
      })

      await apiKit.decoder.decodeData('0x1234', contractAddress, { chainId: mainnet })
      expect(fetchData).to.have.been.calledWith({
        url: `${decoderUrl}/data-decoder`,
        method: 'POST',
        body: { data: '0x1234', to: contractAddress, chainId: 1 }
      })
    })
  })

  describe('indexerUrls', () => {
    const sepoliaIndexer = 'https://my-indexer.example.com/api'
    const customChain = 123456789n
    const customChainIndexer = 'https://my-chain-indexer.example.com/api/'

    const apiKit = new SafeApiKit({
      apiKey,
      indexerUrls: [
        { chainId: sepolia, url: sepoliaIndexer },
        { chainId: customChain, url: customChainIndexer }
      ]
    })

    it('should use the URL of the chain of the request, without the apiKey', async () => {
      await apiKit.indexer.getSafeInfo(safeAddress, { chainId: sepolia })
      expect(fetchData).to.have.been.calledWith(
        {
          url: `${sepoliaIndexer}/v1/safes/${safeAddress}/`,
          method: 'GET'
        },
        undefined
      )

      await apiKit.indexer.getServiceInfo({ chainId: customChain })
      expect(fetchData).to.have.been.calledWith({
        url: 'https://my-chain-indexer.example.com/api/v1/about',
        method: 'GET'
      })
    })

    it('should use the hosted indexer for the chains without URL, with the apiKey', async () => {
      await apiKit.indexer.getSafeInfo(`eth:${safeAddress}`, { chainId: mainnet })
      expect(fetchData).to.have.been.calledWith(
        {
          url: `${getTransactionServiceUrl(mainnet)}/v1/safes/${safeAddress}/`,
          method: 'GET'
        },
        apiKey
      )
    })

    it('should send the apiKey to the hosted queue and decoder, but not to custom URLs', async () => {
      await apiKit.queue.getTransaction('0x1234')
      expect(fetchData).to.have.been.calledWith(sinon.match({ method: 'GET' }), apiKey)

      const customKit = new SafeApiKit({
        apiKey,
        queueServiceUrl: 'https://my-queue.example.com/api',
        decoderServiceUrl: 'https://my-decoder.example.com/api'
      })
      await customKit.queue.getTransaction('0x1234')
      expect(fetchData).to.have.been.calledWith(
        { url: 'https://my-queue.example.com/api/v1/multisig-transactions/0x1234', method: 'GET' },
        undefined
      )
      await customKit.decoder.decodeData('0x1234')
      expect(fetchData).to.have.been.calledWith(
        sinon.match({ url: 'https://my-decoder.example.com/api/v1/data-decoder' }),
        undefined
      )
    })

    it('should not send the apiKey when the hosted hostname only appears in the path, the query or another host', async () => {
      const proxyKit = new SafeApiKit({
        apiKey,
        queueServiceUrl: 'https://api.safe.global.my-proxy.com/api',
        decoderServiceUrl: 'https://my-decoder.example.com/api.safe.global/api'
      })
      await proxyKit.queue.getDelegates({ safeAddress, label: 'api.safe.global' })
      expect(fetchData).to.have.been.calledWith(
        sinon.match({
          url: sinon.match(/^https:\/\/api\.safe\.global\.my-proxy\.com\/.*label=api\.safe\.global/)
        }),
        undefined
      )
      await proxyKit.decoder.decodeData('0x1234')
      expect(fetchData).to.have.been.calledWith(
        sinon.match({ url: 'https://my-decoder.example.com/api.safe.global/api/v1/data-decoder' }),
        undefined
      )
    })

    it('should not need an apiKey for the chains with URL', async () => {
      const selfHostedKit = new SafeApiKit({
        indexerUrls: [{ chainId: sepolia, url: sepoliaIndexer }]
      })
      await selfHostedKit.indexer.getServiceInfo({ chainId: sepolia })
      expect(fetchData).to.have.been.calledWith({
        url: `${sepoliaIndexer}/v1/about`,
        method: 'GET'
      })
      await expect(selfHostedKit.indexer.getServiceInfo({ chainId: mainnet })).to.be.rejectedWith(
        'apiKey is mandatory to use the Safe hosted indexer of chainId 1'
      )
    })
  })
})
