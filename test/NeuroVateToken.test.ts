import { expect } from "chai";
import { ethers } from "hardhat";
import { NeuroVateToken } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("NeuroVateToken", () => {
  let token: NeuroVateToken;
  let owner: SignerWithAddress;
  let addr1: SignerWithAddress;
  let addr2: SignerWithAddress;

  const MAX_SUPPLY = ethers.parseEther("100000000"); // 100M

  beforeEach(async () => {
    [owner, addr1, addr2] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("NeuroVateToken");
    token = await Token.deploy(owner.address);
    await token.waitForDeployment();
  });

  describe("Deployment", () => {
    it("should set correct name and symbol", async () => {
      expect(await token.name()).to.equal("NeuroVate Token");
      expect(await token.symbol()).to.equal("NVT");
    });

    it("should mint 10M tokens to owner on deploy", async () => {
      const balance = await token.balanceOf(owner.address);
      expect(balance).to.equal(ethers.parseEther("10000000"));
    });

    it("should set owner correctly", async () => {
      expect(await token.owner()).to.equal(owner.address);
    });
  });

  describe("Minting", () => {
    it("should allow owner to mint tokens", async () => {
      const amount = ethers.parseEther("1000");
      await token.mint(addr1.address, amount);
      expect(await token.balanceOf(addr1.address)).to.equal(amount);
    });

    it("should emit TokensMinted event", async () => {
      const amount = ethers.parseEther("500");
      await expect(token.mint(addr1.address, amount))
        .to.emit(token, "TokensMinted")
        .withArgs(addr1.address, amount);
    });

    it("should revert if non-owner tries to mint", async () => {
      await expect(
        token.connect(addr1).mint(addr2.address, ethers.parseEther("100"))
      ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
    });

    it("should revert if minting exceeds max supply", async () => {
      await expect(
        token.mint(addr1.address, MAX_SUPPLY) // would exceed since 10M already minted
      ).to.be.revertedWith("NVT: exceeds max supply");
    });
  });

  describe("Transfers", () => {
    it("should transfer tokens between accounts", async () => {
      await token.mint(addr1.address, ethers.parseEther("1000"));
      await token.connect(addr1).transfer(addr2.address, ethers.parseEther("400"));
      expect(await token.balanceOf(addr2.address)).to.equal(ethers.parseEther("400"));
      expect(await token.balanceOf(addr1.address)).to.equal(ethers.parseEther("600"));
    });
  });

  describe("Voting", () => {
    it("should track voting power after self-delegation", async () => {
      await token.mint(addr1.address, ethers.parseEther("1000"));
      await token.connect(addr1).delegate(addr1.address);
      expect(await token.getVotes(addr1.address)).to.equal(ethers.parseEther("1000"));
    });
  });
});
