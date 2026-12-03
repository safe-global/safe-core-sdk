const TRANSACTION_SERVICE_URL = 'https://api.safe.global/tx-service'

export const DEFAULT_QUEUE_SERVICE_URL = 'https://api.safe.global/queue/api'

export const DEFAULT_DECODER_SERVICE_URL = 'https://api.safe.global/decoder/api'

const SAFE_HOSTED_HOSTNAMES = ['api.safe.global', 'api.5afe.dev']

export const isSafeHostedUrl = (url: string): boolean => {
  try {
    return SAFE_HOSTED_HOSTNAMES.includes(new URL(url).hostname)
  } catch {
    return false
  }
}

type NetworkShortName = {
  shortName: string
  chainId: bigint
}

export const networks: NetworkShortName[] = [
  { chainId: 1n, shortName: 'eth' },
  { chainId: 10n, shortName: 'oeth' },
  { chainId: 50n, shortName: 'xdc' },
  { chainId: 56n, shortName: 'bnb' },
  { chainId: 100n, shortName: 'gno' },
  { chainId: 130n, shortName: 'unichain' },
  { chainId: 137n, shortName: 'pol' },
  { chainId: 143n, shortName: 'monad' },
  { chainId: 146n, shortName: 'sonic' },
  { chainId: 196n, shortName: 'okb' },
  { chainId: 204n, shortName: 'opbnb' },
  { chainId: 324n, shortName: 'zksync' },
  { chainId: 480n, shortName: 'wc' },
  { chainId: 677n, shortName: 'bot' },
  { chainId: 988n, shortName: 'stable' },
  { chainId: 999n, shortName: 'hyper' },
  { chainId: 1001n, shortName: 'kairos' },
  { chainId: 1672n, shortName: 'pharos' },
  { chainId: 1874n, shortName: 'wch-sepolia' },
  { chainId: 1875n, shortName: 'wch' },
  { chainId: 2818n, shortName: 'morph' },
  { chainId: 3338n, shortName: 'peaq' },
  { chainId: 4217n, shortName: 'tempo' },
  { chainId: 4221n, shortName: 'bradbury' },
  { chainId: 4326n, shortName: 'mega' },
  { chainId: 4663n, shortName: 'robinhood' },
  { chainId: 5000n, shortName: 'mantle' },
  { chainId: 5003n, shortName: 'mnt-sep' },
  { chainId: 5042n, shortName: 'arc' },
  { chainId: 8217n, shortName: 'kaia' },
  { chainId: 8453n, shortName: 'base' },
  { chainId: 9745n, shortName: 'plasma' },
  { chainId: 10143n, shortName: 'monad-testnet' },
  { chainId: 10200n, shortName: 'chi' },
  { chainId: 16661n, shortName: '0g' },
  { chainId: 20994n, shortName: 'fluent-testnet' },
  { chainId: 25363n, shortName: 'fluent' },
  { chainId: 33002n, shortName: 'zero' },
  { chainId: 36900n, shortName: 'adi' },
  { chainId: 42161n, shortName: 'arb1' },
  { chainId: 42220n, shortName: 'celo' },
  { chainId: 42431n, shortName: 'tempo-moderato' },
  { chainId: 43111n, shortName: 'hemi' },
  { chainId: 43114n, shortName: 'avax' },
  { chainId: 46630n, shortName: 'robinhood-testnet' },
  { chainId: 57073n, shortName: 'ink' },
  { chainId: 59144n, shortName: 'linea' },
  { chainId: 80069n, shortName: 'bep' },
  { chainId: 80094n, shortName: 'berachain' },
  { chainId: 84532n, shortName: 'basesep' },
  { chainId: 102030n, shortName: 'ctc' },
  { chainId: 534352n, shortName: 'scr' },
  { chainId: 747474n, shortName: 'katana' },
  { chainId: 936485n, shortName: 'zenith-testnet' },
  { chainId: 5042002n, shortName: 'arc-testnet' },
  { chainId: 11142220n, shortName: 'celo-sep' },
  { chainId: 11155111n, shortName: 'sep' },
  { chainId: 42424242n, shortName: 'genlayer' },
  { chainId: 1313161554n, shortName: 'aurora' }
]

export const getNetworkShortName = (chainId: bigint): string => {
  const network = networks.find((n) => n.chainId === chainId)
  if (!network) {
    throw new Error(`Network with chainId ${chainId} not found`)
  }
  return network.shortName
}

export const getTransactionServiceUrl = (chainId: bigint) => {
  return `${TRANSACTION_SERVICE_URL}/${getNetworkShortName(chainId)}/api`
}
