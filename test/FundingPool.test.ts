import { expect } from "chai";
import { ethers } from "hardhat";
import { ResearchRegistry, FundingPool } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("FundingPool", () => {
  let registry: ResearchRegistry;
  let fundingPool: FundingPool;
  let owner: SignerWithAddress;
  let researcher: SignerWithAddress;
  let funder1: SignerWithAddress;
  let funder2: SignerWithAddress;
  let reviewer1: SignerWithAddress;
  let reviewer2: SignerWithAddress;
  let reviewer3: SignerWithAddress;

  const fundingGoal = ethers.parseEther("3");
  const milestone1 = ethers.parseEther("1");
  const milestone2 = ethers.parseEther("1");
  const milestone3 = ethers.parseEther("1");

  beforeEach(async () => {
    [owner, researcher, funder1, funder2, reviewer1, reviewer2, reviewer3] =
      await ethers.getSigners();

    const Registry = await ethers.getContractFactory("ResearchRegistry");
    registry = await Registry.deploy(owner.address);
    await registry.waitForDeployment();

    const Pool = await ethers.getContractFactory("FundingPool");
    fundingPool = await Pool.deploy(
      await registry.getAddress(),
      owner.address
    );
    await fundingPool.waitForDeployment();

    // Submit and approve a project
    await registry
      .connect(researcher)
      .submitProject("Test Research", "QmHash", "Neuroscience", "Africa", fundingGoal);

    await registry.addReviewer(reviewer1.address);
    await registry.addReviewer(reviewer2.address);
    await registry.addReviewer(reviewer3.address);

    // Get project approved via peer review
    await registry.connect(reviewer1).submitReview(1, 80);
    await registry.connect(reviewer2).submitReview(1, 85);
    await registry.connect(reviewer3).submitReview(1, 90);
    // Project should now be Approved
  });

  describe("Funding Initialization", () => {
    it("should initialize funding for an approved project", async () => {
      await fundingPool.initializeFunding(
        1,
        ["Milestone 1", "Milestone 2", "Milestone 3"],
        [milestone1, milestone2, milestone3]
      );

      expect(await fundingPool.fundingExists(1)).to.be.true;
      const info = await fundingPool.getFundingInfo(1);
      expect(info.milestoneCount).to.equal(3);
    });

    it("should revert if milestone amounts don't equal funding goal", async () => {
      await expect(
        fundingPool.initializeFunding(
          1,
          ["Milestone 1"],
          [ethers.parseEther("2")] // Wrong total
        )
      ).to.be.revertedWith("Milestone amounts must equal funding goal");
    });

    it("should revert if project is not approved", async () => {
      // Submit another project that is not yet approved
      await registry
        .connect(researcher)
        .submitProject("Unapproved Project", "QmHash2", "Medicine", "Asia", fundingGoal);

      await expect(
        fundingPool.initializeFunding(2, ["Milestone"], [fundingGoal])
      ).to.be.revertedWith("Project not approved");
    });
  });

  describe("Contributions", () => {
    beforeEach(async () => {
      await fundingPool.initializeFunding(
        1,
        ["Milestone 1", "Milestone 2", "Milestone 3"],
        [milestone1, milestone2, milestone3]
      );
    });

    it("should accept ETH contributions", async () => {
      await fundingPool
        .connect(funder1)
        .contribute(1, { value: ethers.parseEther("1.5") });

      const contribution = await fundingPool.getContribution(1, funder1.address);
      expect(contribution).to.equal(ethers.parseEther("1.5"));
    });

    it("should emit ContributionMade event", async () => {
      await expect(
        fundingPool.connect(funder1).contribute(1, { value: ethers.parseEther("1") })
      )
        .to.emit(fundingPool, "ContributionMade")
        .withArgs(1, funder1.address, ethers.parseEther("1"));
    });

    it("should emit GoalReached event when goal is met", async () => {
      await fundingPool
        .connect(funder1)
        .contribute(1, { value: ethers.parseEther("2") });
      await expect(
        fundingPool.connect(funder2).contribute(1, { value: ethers.parseEther("1") })
      ).to.emit(fundingPool, "GoalReached");
    });

    it("should track multiple contributors", async () => {
      await fundingPool.connect(funder1).contribute(1, { value: ethers.parseEther("1") });
      await fundingPool.connect(funder2).contribute(1, { value: ethers.parseEther("2") });

      const contributors = await fundingPool.getContributors(1);
      expect(contributors.length).to.equal(2);
    });
  });

  describe("Milestone Completion", () => {
    beforeEach(async () => {
      await fundingPool.initializeFunding(
        1,
        ["Phase 1", "Phase 2", "Phase 3"],
        [milestone1, milestone2, milestone3]
      );
      // Fund fully
      await fundingPool
        .connect(funder1)
        .contribute(1, { value: fundingGoal });
    });

    it("should release funds to researcher on milestone completion", async () => {
      const balanceBefore = await ethers.provider.getBalance(researcher.address);
      await fundingPool.completeMilestone(1, 0);
      const balanceAfter = await ethers.provider.getBalance(researcher.address);

      // Researcher should receive milestone amount minus 2% fee
      const expectedPayout = ethers.parseEther("0.98"); // 1 ETH - 2%
      expect(balanceAfter - balanceBefore).to.be.closeTo(
        expectedPayout,
        ethers.parseEther("0.01") // gas tolerance
      );
    });

    it("should emit FundsReleased event", async () => {
      await expect(fundingPool.completeMilestone(1, 0))
        .to.emit(fundingPool, "FundsReleased");
    });

    it("should revert if milestone already completed", async () => {
      await fundingPool.completeMilestone(1, 0);
      await expect(fundingPool.completeMilestone(1, 0)).to.be.revertedWith(
        "Already completed"
      );
    });

    it("should collect platform fees", async () => {
      await fundingPool.completeMilestone(1, 0);
      expect(await fundingPool.totalFeesCollected()).to.equal(
        ethers.parseEther("0.02") // 2% of 1 ETH
      );
    });
  });

  describe("Refunds", () => {
    beforeEach(async () => {
      await fundingPool.initializeFunding(
        1,
        ["Milestone 1", "Milestone 2", "Milestone 3"],
        [milestone1, milestone2, milestone3]
      );
      await fundingPool.connect(funder1).contribute(1, { value: ethers.parseEther("1.5") });
      await fundingPool.connect(funder2).contribute(1, { value: ethers.parseEther("0.5") });
    });

    it("should refund all contributors", async () => {
      const balanceBefore = await ethers.provider.getBalance(funder1.address);
      await fundingPool.issueRefunds(1);
      const balanceAfter = await ethers.provider.getBalance(funder1.address);

      expect(balanceAfter).to.be.gt(balanceBefore);
    });
  });
});
