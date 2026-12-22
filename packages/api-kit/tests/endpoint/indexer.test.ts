import chai from 'chai'
import chaiAsPromised from 'chai-as-promised'
import sinon from 'sinon'
import sinonChai from 'sinon-chai'
import SafeApiKit, { SafeMultisigTransactionEstimate } from '@safe-global/api-kit/index'
import * as httpRequests from '@safe-global/api-kit/utils/httpRequests'
import { getTransactionServiceUrl } from '@safe-global/api-kit/utils/config'
import Safe from '@safe-global/protocol-kit'
import { UserOperation } from '@safe-global/types-kit'
import config from '../utils/config'
import { getKits } from '../utils/setupKits'

chai.use(chaiAsPromised)
chai.use(sinonChai)

const PRIVATE_KEY_1 = '0x83a415ca62e11f5fa5567e98450d0f82ae19ff36ef876c10a8d448c788a53676'

const chainId = 11155111n
const safeAddress = '0xF8ef84392f7542576F6b9d1b140334144930Ac78'
const eip3770SafeAddress = `${config.EIP_3770_PREFIX}:${safeAddress}`
const randomAddress = '0xFFcf8FDEE72ac11b5c542428B35EEF5769C409f0'
const eip3770RandomAddress = `${config.EIP_3770_PREFIX}:${randomAddress}`
const tokenAddress = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14'
const eip3770TokenAddress = `${config.EIP_3770_PREFIX}:${tokenAddress}`
const safeOpHash = '0x8b1840745ec0a6288e868c6e285dadcfebd49e846d307610a9ccd97f445ace93'
const baseUrl = getTransactionServiceUrl(chainId)
const OK = { data: { success: true } }
const BIGINT_CHAIN_ID_ERROR = 'chainId must be a bigint, for example 1n or BigInt(value)'
// FIXME the singleton hack makes that the property is always added by the IndexerClient.
// Remove when it is correctly returned by the service.
const OK_WITH_SINGLETON = { ...OK, singleton: undefined }

let protocolKit: Safe
let safeApiKit: SafeApiKit

describe('Indexer (Transaction Service) endpoints', () => {
  let fetchData: sinon.SinonStub

  before(async () => {
    ;({ safeApiKit, protocolKit } = await getKits({ signer: PRIVATE_KEY_1, safeAddress }))
    fetchData = sinon.stub(httpRequests, 'sendRequest').returns(Promise.resolve(OK))
  })

  after(() => {
    sinon.restore()
  })

  afterEach(() => {
    sinon.resetHistory()
  })

  it('getServiceInfo', async () => {
    await chai
      .expect(safeApiKit.indexer.getServiceInfo({ chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({ url: `${baseUrl}/v1/about`, method: 'GET' })
  })

  it('getServiceSingletonsInfo', async () => {
    await chai
      .expect(safeApiKit.indexer.getServiceSingletonsInfo({ chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/about/singletons`,
      method: 'GET'
    })
  })

  it('getSafesByOwner', async () => {
    await chai
      .expect(safeApiKit.indexer.getSafesByOwner(eip3770RandomAddress, { chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/owners/${randomAddress}/safes/`,
      method: 'GET'
    })
    await chai
      .expect(safeApiKit.indexer.getSafesByOwner('', { chainId }))
      .to.be.rejectedWith('Invalid owner address')
  })

  it('getSafesByModule', async () => {
    await chai
      .expect(safeApiKit.indexer.getSafesByModule(eip3770RandomAddress, { chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/modules/${randomAddress}/safes/`,
      method: 'GET'
    })
    await chai
      .expect(safeApiKit.indexer.getSafesByModule('', { chainId }))
      .to.be.rejectedWith('Invalid module address')
  })

  it('getSafeInfo', async () => {
    await chai
      .expect(safeApiKit.indexer.getSafeInfo(eip3770SafeAddress, { chainId }))
      .to.be.eventually.deep.equals(OK_WITH_SINGLETON)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/safes/${safeAddress}/`,
      method: 'GET'
    })
    await chai
      .expect(safeApiKit.indexer.getSafeInfo('', { chainId }))
      .to.be.rejectedWith('Invalid Safe address')
  })

  it('getSafeCreationInfo', async () => {
    await chai
      .expect(safeApiKit.indexer.getSafeCreationInfo(eip3770SafeAddress, { chainId }))
      .to.be.eventually.deep.equals(OK_WITH_SINGLETON)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/safes/${safeAddress}/creation/`,
      method: 'GET'
    })
  })

  it('estimateSafeTransaction', async () => {
    const safeTransaction: SafeMultisigTransactionEstimate = {
      to: randomAddress,
      value: '0',
      data: '0x',
      operation: 0
    }
    await chai
      .expect(
        safeApiKit.indexer.estimateSafeTransaction(eip3770SafeAddress, safeTransaction, { chainId })
      )
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/safes/${safeAddress}/multisig-transactions/estimations/`,
      method: 'POST',
      body: safeTransaction
    })
  })

  it('getIncomingTransactions', async () => {
    await chai
      .expect(safeApiKit.indexer.getIncomingTransactions(eip3770SafeAddress, { chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/safes/${safeAddress}/incoming-transfers/`,
      method: 'GET'
    })
  })

  it('getIncomingTransactions with query params', async () => {
    await chai
      .expect(
        safeApiKit.indexer.getIncomingTransactions(safeAddress, { from: safeAddress, chainId })
      )
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/safes/${safeAddress}/incoming-transfers/?_from=${safeAddress}`,
      method: 'GET'
    })
  })

  it('getModuleTransactions', async () => {
    await chai
      .expect(
        safeApiKit.indexer.getModuleTransactions(eip3770SafeAddress, {
          module: randomAddress,
          chainId
        })
      )
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/safes/${safeAddress}/module-transactions/?module=${randomAddress}`,
      method: 'GET'
    })
  })

  it('getTransaction', async () => {
    const safeTxHash = '0x71eb4e7daac8a5461c6b946c95895c5732281de9cb9dad6efa139fc42a063229'
    await chai
      .expect(safeApiKit.indexer.getTransaction(safeTxHash, { chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v2/multisig-transactions/${safeTxHash}/`,
      method: 'GET'
    })
    await chai
      .expect(safeApiKit.indexer.getTransaction('', { chainId }))
      .to.be.rejectedWith('Invalid safeTxHash')
    await chai
      .expect(safeApiKit.indexer.getTransaction('..', { chainId }))
      .to.be.rejectedWith('Invalid safeTxHash')
  })

  it('getMultisigTransactions', async () => {
    await chai
      .expect(safeApiKit.indexer.getMultisigTransactions(eip3770SafeAddress, { chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v2/safes/${safeAddress}/multisig-transactions/?executed=true`,
      method: 'GET'
    })
    await chai
      .expect(safeApiKit.indexer.getMultisigTransactions('', { chainId }))
      .to.be.rejectedWith('Invalid Safe address')
  })

  it('getMultisigTransactions with query params', async () => {
    await chai
      .expect(
        safeApiKit.indexer.getMultisigTransactions(safeAddress, {
          nonce: '3',
          ordering: 'nonce',
          limit: 10,
          offset: 20,
          chainId
        })
      )
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v2/safes/${safeAddress}/multisig-transactions/?nonce=3&ordering=nonce&limit=10&offset=20&executed=true`,
      method: 'GET'
    })
  })

  it('getAllTransactions', async () => {
    await chai
      .expect(safeApiKit.indexer.getAllTransactions(eip3770SafeAddress, { limit: 5, chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v2/safes/${safeAddress}/all-transactions/?limit=5`,
      method: 'GET'
    })
  })

  it('getTokenList', async () => {
    await chai
      .expect(safeApiKit.indexer.getTokenList({ search: 'USD', chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/tokens/?search=USD`,
      method: 'GET'
    })
  })

  it('getToken', async () => {
    await chai
      .expect(safeApiKit.indexer.getToken(eip3770TokenAddress, { chainId }))
      .to.be.eventually.deep.equals(OK)
    chai.expect(fetchData).to.have.been.calledWith({
      url: `${baseUrl}/v1/tokens/${tokenAddress}/`,
      method: 'GET'
    })
    await chai
      .expect(safeApiKit.indexer.getToken('', { chainId }))
      .to.be.rejectedWith('Invalid token address')
  })

  describe('SafeOperations', () => {
    it('getSafeOperationsByAddress', async () => {
      await chai
        .expect(safeApiKit.indexer.getSafeOperationsByAddress(safeAddress, { chainId }))
        .to.be.eventually.deep.equals(OK)
      chai.expect(fetchData).to.have.been.calledWith({
        url: `${baseUrl}/v1/safes/${safeAddress}/safe-operations/`,
        method: 'GET'
      })
    })

    it('getPendingSafeOperations', async () => {
      await chai
        .expect(safeApiKit.indexer.getPendingSafeOperations(safeAddress, { chainId }))
        .to.be.eventually.deep.equals(OK)
      chai.expect(fetchData).to.have.been.calledWith({
        url: `${baseUrl}/v1/safes/${safeAddress}/safe-operations/?executed=false`,
        method: 'GET'
      })
    })

    it('getSafeOperation', async () => {
      await chai
        .expect(safeApiKit.indexer.getSafeOperation(safeOpHash, { chainId }))
        .to.be.eventually.deep.equals(OK)
      chai.expect(fetchData).to.have.been.calledWith({
        url: `${baseUrl}/v1/safe-operations/${safeOpHash}/`,
        method: 'GET'
      })
    })

    it('addSafeOperation', async () => {
      const moduleAddress = '0xa581c4A4DB7175302464fF3C06380BC3270b4037'

      const userOperation: UserOperation = {
        sender: safeAddress,
        nonce: '42',
        initCode: '0xfbc38024f74946d9ec31e0c8658dd65e335c6e57c14575250787ec5fb270c08a',
        callData:
          '0x7bb374280000000000000000000000001c7d4b196cb0c7b01d743fbc6116a902379c72380000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000008000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000044a9059cbb00000000000000000000000060c4ab82d06fd7dfe9517e17736c2dcc77443ef000000000000000000000000000000000000000000000000000000000000186a000000000000000000000000000000000000000000000000000000000',
        callGasLimit: 150799n,
        verificationGasLimit: 200691n,
        preVerificationGas: 50943n,
        maxFeePerGas: 1949282597n,
        maxPriorityFeePerGas: 1380000000n,
        paymasterAndData: '0xdff7fa1077bce740a6a212b3995990682c0ba66d',
        signature: '0xsignature'
      }

      const entryPoint = '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789'

      const externalProvider = protocolKit.getSafeProvider().getExternalProvider()
      const timestamp = Number((await externalProvider.getBlock())?.timestamp) || 0

      const validAfter = timestamp - 60_000
      const validUntil = timestamp + 60_000
      const options = { validAfter, validUntil }

      await chai
        .expect(
          safeApiKit.indexer.addSafeOperation({
            entryPoint,
            moduleAddress,
            options,
            safeAddress,
            userOperation,
            chainId
          })
        )
        .to.be.eventually.deep.equals(OK)

      chai.expect(fetchData).to.have.been.calledWith({
        url: `${baseUrl}/v1/safes/${safeAddress}/safe-operations/`,
        method: 'POST',
        body: {
          nonce: userOperation.nonce,
          initCode: userOperation.initCode,
          callData: userOperation.callData,
          callGasLimit: userOperation.callGasLimit.toString(),
          verificationGasLimit: userOperation.verificationGasLimit.toString(),
          preVerificationGas: userOperation.preVerificationGas.toString(),
          maxFeePerGas: userOperation.maxFeePerGas.toString(),
          maxPriorityFeePerGas: userOperation.maxPriorityFeePerGas.toString(),
          paymasterAndData: userOperation.paymasterAndData,
          entryPoint,
          validAfter: new Date(validAfter * 1000).toISOString(),
          validUntil: new Date(validUntil * 1000).toISOString(),
          signature: userOperation.signature,
          moduleAddress
        }
      })
    })

    it('addSafeOperation with a number chainId', async () => {
      const userOperation: UserOperation = {
        sender: safeAddress,
        nonce: '0',
        initCode: '0x',
        callData: '0x',
        callGasLimit: 0n,
        verificationGasLimit: 0n,
        preVerificationGas: 0n,
        maxFeePerGas: 0n,
        maxPriorityFeePerGas: 0n,
        paymasterAndData: '0x',
        signature: '0xsignature'
      }
      await chai
        .expect(
          safeApiKit.indexer.addSafeOperation({
            entryPoint: randomAddress,
            moduleAddress: randomAddress,
            safeAddress: eip3770SafeAddress,
            userOperation,
            chainId: Number(chainId) as unknown as bigint
          })
        )
        .to.be.rejectedWith(TypeError, BIGINT_CHAIN_ID_ERROR)
      chai.expect(fetchData).not.to.have.been.called
    })

    it('getSafeOperationConfirmations', async () => {
      await chai
        .expect(safeApiKit.indexer.getSafeOperationConfirmations(safeOpHash, { limit: 2, chainId }))
        .to.be.eventually.deep.equals(OK)
      chai.expect(fetchData).to.have.been.calledWith({
        url: `${baseUrl}/v1/safe-operations/${safeOpHash}/confirmations/?limit=2`,
        method: 'GET'
      })
      await chai
        .expect(safeApiKit.indexer.getSafeOperationConfirmations('..', { chainId }))
        .to.be.rejectedWith('Invalid SafeOperation hash')
    })

    it('confirmSafeOperation', async () => {
      const senderSignature = await protocolKit.signHash(safeOpHash)
      await chai
        .expect(
          safeApiKit.indexer.confirmSafeOperation(safeOpHash, senderSignature.data, { chainId })
        )
        .to.be.eventually.deep.equals(OK)
      chai.expect(fetchData).to.have.been.calledWith({
        url: `${baseUrl}/v1/safe-operations/${safeOpHash}/confirmations/`,
        method: 'POST',
        body: {
          signature:
            '0x23e70757bcfe1ccba40588ee3ec8fbca7ff4b51ad48703a598fbe98b935b927d064a98cdcfaf2eff00ae05628ed38f15799a732e143f9fce7215a62fe8e14ff020'
        }
      })
    })
  })

  it('uses the indexerUrls entry of the chain', async () => {
    const indexerServiceUrl = 'http://my-custom-tx-service.com/api'
    const apiKit = new SafeApiKit({ indexerUrls: [{ chainId, url: indexerServiceUrl }] })
    await chai.expect(apiKit.indexer.getServiceInfo({ chainId })).to.be.fulfilled
    chai
      .expect(fetchData)
      .to.have.been.calledWith({ url: `${indexerServiceUrl}/v1/about`, method: 'GET' })
  })

  it('rejects a number chainId instead of missing the indexerUrls entry of the chain', async () => {
    const indexerServiceUrl = 'http://my-custom-tx-service.com/api'
    const apiKit = new SafeApiKit({ indexerUrls: [{ chainId, url: indexerServiceUrl }] })
    const numberChainId = Number(chainId) as unknown as bigint
    await chai
      .expect(apiKit.indexer.getServiceInfo({ chainId: numberChainId }))
      .to.be.rejectedWith(TypeError, BIGINT_CHAIN_ID_ERROR)
    await chai
      .expect(apiKit.indexer.getSafeInfo(eip3770SafeAddress, { chainId: numberChainId }))
      .to.be.rejectedWith(TypeError, BIGINT_CHAIN_ID_ERROR)
    chai.expect(fetchData).not.to.have.been.called
  })
})
