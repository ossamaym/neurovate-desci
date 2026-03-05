import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with:", deployer.address);
  console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH\n");

  // 1. Deploy NeuroVateToken
  console.log("1. Deploying NeuroVateToken...");
  const Token = await ethers.getContractFactory("NeuroVateToken");
  const token = await Token.deploy(deployer.address);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("   NeuroVateToken deployed to:", tokenAddress);

  // 2. Deploy ResearchRegistry
  console.log("2. Deploying ResearchRegistry...");
  const Registry = await ethers.getContractFactory("ResearchRegistry");
  const registry = await Registry.deploy(deployer.address);
  await registry.waitForDeployment();
  const registryAddress = await registry.getAddress();
  console.log("   ResearchRegistry deployed to:", registryAddress);

  // 3. Deploy FundingPool
  console.log("3. Deploying FundingPool...");
  const Pool = await ethers.getContractFactory("FundingPool");
  const fundingPool = await Pool.deploy(registryAddress, deployer.address);
  await fundingPool.waitForDeployment();
  const fundingPoolAddress = await fundingPool.getAddress();
  console.log("   FundingPool deployed to:", fundingPoolAddress);

  // 4. Deploy NeuroVateDAO
  console.log("4. Deploying NeuroVateDAO...");
  const DAO = await ethers.getContractFactory("NeuroVateDAO");
  const dao = await DAO.deploy(
    tokenAddress,
    registryAddress,
    fundingPoolAddress,
    deployer.address
  );
  await dao.waitForDeployment();
  const daoAddress = await dao.getAddress();
  console.log("   NeuroVateDAO deployed to:", daoAddress);

  // 5. Post-deployment setup
  console.log("\n5. Post-deployment setup...");

  // Transfer FundingPool ownership to DAO so DAO can execute proposals
  await fundingPool.transferOwnership(daoAddress);
  console.log("   FundingPool ownership transferred to DAO");

  // Transfer Registry ownership to DAO
  await registry.transferOwnership(daoAddress);
  console.log("   ResearchRegistry ownership transferred to DAO");

  // Distribute initial NVT tokens for community
  const communityAmount = ethers.parseEther("30000000"); // 30M for community
  await token.mint(daoAddress, communityAmount);
  console.log("   Minted 30M NVT to DAO treasury");

  console.log("\n=== Deployment Complete ===");
  console.log({
    NeuroVateToken: tokenAddress,
    ResearchRegistry: registryAddress,
    FundingPool: fundingPoolAddress,
    NeuroVateDAO: daoAddress,
  });

  console.log("\nAdd these to your .env.local:");
  console.log(`NEXT_PUBLIC_CONTRACT_TOKEN=${tokenAddress}`);
  console.log(`NEXT_PUBLIC_CONTRACT_REGISTRY=${registryAddress}`);
  console.log(`NEXT_PUBLIC_CONTRACT_FUNDING_POOL=${fundingPoolAddress}`);
  console.log(`NEXT_PUBLIC_CONTRACT_DAO=${daoAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
