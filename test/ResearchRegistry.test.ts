import { expect } from "chai";
import { ethers } from "hardhat";
import { ResearchRegistry } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("ResearchRegistry", () => {
  let registry: ResearchRegistry;
  let owner: SignerWithAddress;
  let researcher: SignerWithAddress;
  let reviewer1: SignerWithAddress;
  let reviewer2: SignerWithAddress;
  let reviewer3: SignerWithAddress;

  const fundingGoal = ethers.parseEther("5");

  beforeEach(async () => {
    [owner, researcher, reviewer1, reviewer2, reviewer3] = await ethers.getSigners();
    const Registry = await ethers.getContractFactory("ResearchRegistry");
    registry = await Registry.deploy(owner.address);
    await registry.waitForDeployment();
  });

  describe("Project Submission", () => {
    it("should allow anyone to submit a project", async () => {
      const tx = await registry
        .connect(researcher)
        .submitProject("Test Project", "QmHash123", "Neuroscience", "Africa", fundingGoal);
      const receipt = await tx.wait();

      const projectCount = await registry.projectCount();
      expect(projectCount).to.equal(1);
    });

    it("should emit ProjectSubmitted event", async () => {
      await expect(
        registry
          .connect(researcher)
          .submitProject("Test Project", "QmHash123", "Neuroscience", "Africa", fundingGoal)
      )
        .to.emit(registry, "ProjectSubmitted")
        .withArgs(1, researcher.address, "Test Project");
    });

    it("should store project details correctly", async () => {
      await registry
        .connect(researcher)
        .submitProject("My Research", "QmABC", "Medicine", "Asia", fundingGoal);

      const project = await registry.getProject(1);
      expect(project.title).to.equal("My Research");
      expect(project.researcher).to.equal(researcher.address);
      expect(project.ipfsHash).to.equal("QmABC");
      expect(project.category).to.equal("Medicine");
      expect(project.region).to.equal("Asia");
      expect(project.fundingGoal).to.equal(fundingGoal);
      expect(project.status).to.equal(0); // Submitted
    });

    it("should revert with empty title", async () => {
      await expect(
        registry.connect(researcher).submitProject("", "QmHash", "Cat", "Region", fundingGoal)
      ).to.be.revertedWith("Title required");
    });

    it("should revert with zero funding goal", async () => {
      await expect(
        registry.connect(researcher).submitProject("Title", "QmHash", "Cat", "Region", 0)
      ).to.be.revertedWith("Funding goal must be > 0");
    });

    it("should track researcher projects", async () => {
      await registry
        .connect(researcher)
        .submitProject("Project 1", "QmHash1", "Neuroscience", "Africa", fundingGoal);
      await registry
        .connect(researcher)
        .submitProject("Project 2", "QmHash2", "Medicine", "Asia", fundingGoal);

      const projects = await registry.getResearcherProjects(researcher.address);
      expect(projects.length).to.equal(2);
      expect(projects[0]).to.equal(1);
      expect(projects[1]).to.equal(2);
    });
  });

  describe("Peer Review", () => {
    beforeEach(async () => {
      await registry
        .connect(researcher)
        .submitProject("Test Project", "QmHash", "Neuroscience", "Africa", fundingGoal);
      await registry.addReviewer(reviewer1.address);
      await registry.addReviewer(reviewer2.address);
      await registry.addReviewer(reviewer3.address);
    });

    it("should allow reviewers to submit reviews", async () => {
      await expect(registry.connect(reviewer1).submitReview(1, 80))
        .to.emit(registry, "ReviewSubmitted")
        .withArgs(1, reviewer1.address, 80);
    });

    it("should update status to UnderReview after first review", async () => {
      await registry.connect(reviewer1).submitReview(1, 75);
      const project = await registry.getProject(1);
      expect(project.status).to.equal(1); // UnderReview
    });

    it("should auto-approve if avg score >= 70 with 3+ reviews", async () => {
      await registry.connect(reviewer1).submitReview(1, 80);
      await registry.connect(reviewer2).submitReview(1, 85);
      await registry.connect(reviewer3).submitReview(1, 90);

      const project = await registry.getProject(1);
      expect(project.status).to.equal(2); // Approved
      expect(project.reviewScore).to.equal(85); // avg of 80, 85, 90
    });

    it("should not auto-approve if avg score < 70", async () => {
      await registry.connect(reviewer1).submitReview(1, 50);
      await registry.connect(reviewer2).submitReview(1, 60);
      await registry.connect(reviewer3).submitReview(1, 65);

      const project = await registry.getProject(1);
      expect(project.status).to.equal(1); // Still UnderReview
    });

    it("should revert if non-reviewer submits review", async () => {
      await expect(
        registry.connect(researcher).submitReview(1, 80)
      ).to.be.revertedWith("Not a reviewer");
    });

    it("should revert double review from same reviewer", async () => {
      await registry.connect(reviewer1).submitReview(1, 80);
      await expect(
        registry.connect(reviewer1).submitReview(1, 90)
      ).to.be.revertedWith("Already reviewed");
    });
  });

  describe("Admin Controls", () => {
    it("should allow owner to update project status", async () => {
      await registry
        .connect(researcher)
        .submitProject("Test Project", "QmHash", "Category", "Region", fundingGoal);
      await registry.updateProjectStatus(1, 3); // Rejected

      const project = await registry.getProject(1);
      expect(project.status).to.equal(3);
    });

    it("should allow owner to add/remove reviewers", async () => {
      await registry.addReviewer(reviewer1.address);
      expect(await registry.isReviewer(reviewer1.address)).to.be.true;

      await registry.removeReviewer(reviewer1.address);
      expect(await registry.isReviewer(reviewer1.address)).to.be.false;
    });
  });
});
