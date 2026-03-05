# NeuroVate DeSci

**Decentralized Science Platform for democratizing access to scientific funding in underserved regions.**

NeuroVate DeSci removes traditional gatekeepers from scientific funding. Researchers anywhere in the world can submit proposals, receive peer review, and get community-backed grants — transparently on-chain via Ethereum smart contracts.

---

## Architecture

```
neurovate-desci/
├── contracts/               # Solidity smart contracts
│   ├── NeuroVateToken.sol   # ERC20 governance token (NVT) with ERC20Votes
│   ├── ResearchRegistry.sol # Research project submission & peer review
│   ├── FundingPool.sol      # ETH escrow with milestone-based fund release
│   └── NeuroVateDAO.sol     # On-chain governance for funding decisions
├── scripts/
│   └── deploy.ts            # Deployment script
├── test/                    # Hardhat/Chai contract tests
│   ├── NeuroVateToken.test.ts
│   ├── ResearchRegistry.test.ts
│   └── FundingPool.test.ts
├── frontend/                # Next.js 14 application
│   └── src/
│       ├── app/             # App Router pages
│       │   ├── page.tsx     # Landing page
│       │   ├── projects/    # Browse & fund research
│       │   ├── submit/      # Submit a proposal
│       │   └── governance/  # Vote on proposals
│       ├── components/      # Reusable UI components
│       └── lib/             # Types, constants, utilities
├── hardhat.config.ts
└── package.json
```

---

## Smart Contracts

### NeuroVateToken (NVT)
- ERC20 governance token with vote-delegation (`ERC20Votes`)
- Max supply: 100,000,000 NVT
- 10M minted to deployer (treasury/team) at deploy

### ResearchRegistry
- Submit research proposals with IPFS-stored documentation
- Peer review system: reviewers score 0–100; average auto-approves at ≥70 with 3+ reviews
- Admins can manually update project status

### FundingPool
- Milestone-based ETH escrow for approved projects
- Funders contribute ETH; owner releases funds per completed milestone
- 2% platform fee on each milestone payout
- Refund mechanism for cancelled/rejected projects

### NeuroVateDAO
- Token holders (min. 100 NVT) can create funding proposals
- 7-day voting period, 10% quorum, 60% pass threshold
- Executes on-chain: project activation and milestone releases

---

## Getting Started

### Prerequisites
- Node.js >= 18
- npm or yarn

### Install Dependencies

```bash
# Root (Hardhat contracts)
npm install

# Frontend
cd frontend && npm install
```

### Environment Setup

```bash
cp .env.example .env
# Fill in PRIVATE_KEY, ALCHEMY_API_KEY, ETHERSCAN_API_KEY
```

### Compile Contracts

```bash
npm run compile
```

### Run Tests

```bash
# Smart contract tests
npm test

# Frontend component tests
cd frontend && npm test
```

### Local Development

```bash
# Terminal 1: Start local Hardhat node
npm run node

# Terminal 2: Deploy contracts to local node
npm run deploy:local

# Terminal 3: Start frontend
npm run frontend:dev
```

### Deploy to Testnet (Sepolia)

```bash
npm run deploy:testnet
```

---

## Platform Flow

1. **Researcher** submits proposal (title, IPFS hash, category, region, funding goal)
2. **Peer reviewers** score the project; >=3 reviews with avg >=70 auto-approves
3. **DAO member** (100+ NVT) creates a FundProject proposal
4. **Token holders** vote FOR/AGAINST over 7 days
5. If passed: project is activated, funding pool is initialized with milestones
6. **Funders** contribute ETH to the project pool
7. **DAO** votes on ReleaseMilestone proposals as research progresses
8. Researcher receives ETH payouts minus 2% platform fee per milestone

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | Solidity 0.8.24, OpenZeppelin v5 |
| Contract Framework | Hardhat |
| Testing | Chai, Hardhat Network |
| Frontend | Next.js 14 (App Router), TypeScript |
| Styling | Tailwind CSS |
| Web3 | wagmi v2, viem, ethers v6 |
| State | TanStack Query |
| Storage | IPFS (proposals & research data) |

---

## License

MIT
