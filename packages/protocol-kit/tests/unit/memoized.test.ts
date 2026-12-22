import chai from 'chai'
import SafeProvider from '@safe-global/protocol-kit/SafeProvider'
import { createMemoizedFunction } from '@safe-global/protocol-kit/utils/memoized'

describe('createMemoizedFunction', () => {
  it('keeps cache keys distinct for different SafeProvider arguments', () => {
    const memoized = createMemoizedFunction((args: { safeProvider: SafeProvider }) =>
      args.safeProvider.provider.toString()
    )

    const providerA = new SafeProvider({ provider: 'http://a.example' })
    const providerB = new SafeProvider({ provider: 'http://b.example' })

    memoized({ safeProvider: providerA })
    memoized({ safeProvider: providerB })
    const resultA = memoized({ safeProvider: providerA })
    const resultB = memoized({ safeProvider: providerB })

    chai.expect(resultA).to.equal('http://a.example')
    chai.expect(resultB).to.equal('http://b.example')
  })

  it('reuses the cached result for a repeated identical call', () => {
    let callbackInvocations = 0
    const memoized = createMemoizedFunction((args: { safeProvider: SafeProvider }) => {
      callbackInvocations += 1
      return args.safeProvider.provider.toString()
    })

    const safeProvider = new SafeProvider({ provider: 'http://a.example' })

    memoized({ safeProvider })
    memoized({ safeProvider })

    chai.expect(callbackInvocations).to.equal(1)
  })
})
