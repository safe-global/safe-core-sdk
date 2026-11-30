import chai from 'chai'
import chaiAsPromised from 'chai-as-promised'
import SafeApiKit from '@safe-global/api-kit/index'
import config from '../../utils/config'
import { getApiKit } from '../../utils/setupKits'

chai.use(chaiAsPromised)

let safeApiKit: SafeApiKit

describe('getPendingTransactions', () => {
  before(async () => {
    safeApiKit = getApiKit()
  })

  it('should fail if safeAddress is empty', async () => {
    const safeAddress = ''
    await chai
      .expect(
        safeApiKit.queue.getPendingTransactions([
          {
            address: safeAddress,
            chainIds: [config.CHAIN_ID]
          }
        ])
      )
      .to.be.rejectedWith('Invalid Safe address')
  })

  it('should return an empty list if there are no pending transactions', async () => {
    const safeAddress = '0x513697456eDb113aDCAA1bbDA5bE59D9D7A2efd1' // Safe without pending transactions
    const transactionList = await safeApiKit.queue.getPendingTransactions([
      {
        address: safeAddress,
        chainIds: [config.CHAIN_ID]
      }
    ])
    chai.expect(transactionList.count).to.be.equal(0)
    chai.expect(transactionList.results.length).to.be.equal(0)
  })

  it('should return the the transaction list', async () => {
    const safeAddress = '0x95eF108E0dcC050c129fbBEB0456D1121c98A59c' // Safe with pending transaction
    const transactionList = await safeApiKit.queue.getPendingTransactions([
      {
        address: safeAddress,
        chainIds: [config.CHAIN_ID]
      }
    ])
    chai.expect(transactionList.count).to.be.equal(10)
    chai.expect(transactionList.results.length).to.be.equal(10)
    transactionList.results.forEach((transaction) => {
      chai.expect(transaction.txHash).to.be.null
      chai.expect(transaction.safe.toLowerCase()).to.be.equal(safeAddress.toLowerCase())
    })
  })

  it('should fail if the Safe address has an EIP-3770 prefix', async () => {
    const safeAddress = '0x95eF108E0dcC050c129fbBEB0456D1121c98A59c'
    await chai
      .expect(
        safeApiKit.queue.getPendingTransactions([
          {
            address: `${config.EIP_3770_PREFIX}:${safeAddress}`,
            chainIds: [config.CHAIN_ID]
          }
        ])
      )
      .to.be.rejectedWith('The Safes of a list take an address without EIP-3770 prefix')
  })

  it('should return a maximum of 2 transactions with limit = 2', async () => {
    const safeAddress = '0x95eF108E0dcC050c129fbBEB0456D1121c98A59c' // Safe with pending transaction
    const transactionList = await safeApiKit.queue.getPendingTransactions(
      [{ address: safeAddress, chainIds: [config.CHAIN_ID] }],
      {
        limit: 2
      }
    )

    chai.expect(transactionList).to.have.property('count').greaterThan(1)
    chai.expect(transactionList).to.have.property('results').to.be.an('array')
    chai.expect(transactionList.results.length).to.be.equal(2)
  })

  it('should return all pending transactions excluding the first one with offset = 1', async () => {
    const safeAddress = '0x95eF108E0dcC050c129fbBEB0456D1121c98A59c' // Safe with pending transaction
    const transactionList = await safeApiKit.queue.getPendingTransactions(
      [{ address: safeAddress, chainIds: [config.CHAIN_ID] }],
      {
        offset: 1
      }
    )

    chai.expect(transactionList).to.have.property('count').greaterThan(1)
    chai.expect(transactionList).to.have.property('results').to.be.an('array')
    chai.expect(transactionList.results.length).to.be.lessThanOrEqual(transactionList.count - 1)
  })

  it('should order the transactions by descending nonce with nonceOrder = desc', async () => {
    const safeAddress = '0x95eF108E0dcC050c129fbBEB0456D1121c98A59c' // Safe with pending transaction
    const { results } = await safeApiKit.queue.getPendingTransactions(
      [{ address: safeAddress, chainIds: [config.CHAIN_ID] }],
      {
        nonceOrder: 'desc'
      }
    )

    const nonces = results.map((transaction) => BigInt(transaction.nonce))
    chai.expect([...nonces].sort((a, b) => (a > b ? -1 : 1))).to.deep.equal(nonces)
  })

  it('should merge the pending transactions of Safes on different chains', async () => {
    const mainnetSafe = { address: '0x8675B754342754A30A2AeF474D114d8460bca19b', chainIds: [1n] }
    // Safe with a fixed list of pending transactions, so the counts don't change between the requests
    const sepoliaSafe = {
      address: '0x95eF108E0dcC050c129fbBEB0456D1121c98A59c',
      chainIds: [config.CHAIN_ID]
    }

    const { count: mainnetCount } = await safeApiKit.queue.getPendingTransactions([mainnetSafe], {
      limit: 1
    })
    const { count: sepoliaCount } = await safeApiKit.queue.getPendingTransactions([sepoliaSafe], {
      limit: 1
    })
    const { count } = await safeApiKit.queue.getPendingTransactions([mainnetSafe, sepoliaSafe], {
      limit: 1
    })
    chai.expect(count).to.be.equal(mainnetCount + sepoliaCount)
  })

  it('should fail as a whole if a Safe does not exist on one of its chains', async () => {
    await chai
      .expect(
        safeApiKit.queue.getPendingTransactions([
          {
            address: '0xF8ef84392f7542576F6b9d1b140334144930Ac78', // Safe that only exists on Sepolia
            chainIds: [config.CHAIN_ID, 1n]
          }
        ])
      )
      .to.be.rejectedWith('does not exist on the selected chain')
  })
})
