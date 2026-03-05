// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./ResearchRegistry.sol";

/**
 * @title FundingPool
 * @notice Manages ETH funding for approved research projects.
 *         Funders contribute ETH, which is held in escrow and released
 *         to researchers upon milestone completion.
 */
contract FundingPool is Ownable, ReentrancyGuard {
    ResearchRegistry public immutable registry;

    struct Milestone {
        string description;
        uint256 releaseAmount; // wei to release upon approval
        bool completed;
        bool fundsReleased;
    }

    struct Funding {
        uint256 projectId;
        uint256 totalRaised;
        uint256 totalReleased;
        bool goalReached;
        mapping(address => uint256) contributions;
        address[] contributors;
        Milestone[] milestones;
    }

    mapping(uint256 => Funding) private fundings;
    // Track which projects have a Funding record
    mapping(uint256 => bool) public fundingExists;

    uint256 public platformFeePercent = 2; // 2% platform fee
    uint256 public totalFeesCollected;

    event FundingInitialized(uint256 indexed projectId, uint256 goal);
    event ContributionMade(uint256 indexed projectId, address indexed contributor, uint256 amount);
    event GoalReached(uint256 indexed projectId, uint256 totalRaised);
    event MilestoneCompleted(uint256 indexed projectId, uint256 milestoneIndex);
    event FundsReleased(uint256 indexed projectId, uint256 milestoneIndex, uint256 amount);
    event RefundIssued(uint256 indexed projectId, address indexed contributor, uint256 amount);

    constructor(address registryAddress, address initialOwner)
        Ownable(initialOwner)
    {
        registry = ResearchRegistry(registryAddress);
    }

    /**
     * @notice Initialize funding for an approved project with milestones
     * @param projectId The approved project ID from the registry
     * @param milestoneDescriptions Array of milestone descriptions
     * @param milestoneAmounts Array of ETH amounts (wei) per milestone
     */
    function initializeFunding(
        uint256 projectId,
        string[] calldata milestoneDescriptions,
        uint256[] calldata milestoneAmounts
    ) external onlyOwner {
        require(!fundingExists[projectId], "Funding already initialized");
        require(milestoneDescriptions.length == milestoneAmounts.length, "Mismatched arrays");
        require(milestoneDescriptions.length > 0, "At least one milestone required");

        ResearchRegistry.ResearchProject memory project = registry.getProject(projectId);
        require(
            project.status == ResearchRegistry.ProjectStatus.Approved,
            "Project not approved"
        );

        uint256 totalMilestones = 0;
        for (uint256 i = 0; i < milestoneAmounts.length; i++) {
            totalMilestones += milestoneAmounts[i];
        }
        require(totalMilestones == project.fundingGoal, "Milestone amounts must equal funding goal");

        fundingExists[projectId] = true;
        Funding storage f = fundings[projectId];
        f.projectId = projectId;

        for (uint256 i = 0; i < milestoneDescriptions.length; i++) {
            f.milestones.push(Milestone({
                description: milestoneDescriptions[i],
                releaseAmount: milestoneAmounts[i],
                completed: false,
                fundsReleased: false
            }));
        }

        emit FundingInitialized(projectId, project.fundingGoal);
    }

    /**
     * @notice Contribute ETH to a research project
     * @param projectId The project to fund
     */
    function contribute(uint256 projectId) external payable nonReentrant {
        require(fundingExists[projectId], "Funding not initialized");
        require(msg.value > 0, "Contribution must be > 0");

        ResearchRegistry.ResearchProject memory project = registry.getProject(projectId);
        require(
            project.status == ResearchRegistry.ProjectStatus.Approved ||
            project.status == ResearchRegistry.ProjectStatus.Active,
            "Project not accepting funds"
        );

        Funding storage f = fundings[projectId];
        if (f.contributions[msg.sender] == 0) {
            f.contributors.push(msg.sender);
        }
        f.contributions[msg.sender] += msg.value;
        f.totalRaised += msg.value;

        emit ContributionMade(projectId, msg.sender, msg.value);

        if (!f.goalReached && f.totalRaised >= project.fundingGoal) {
            f.goalReached = true;
            emit GoalReached(projectId, f.totalRaised);
        }
    }

    /**
     * @notice Mark a milestone as completed and release funds to researcher
     * @param projectId The project
     * @param milestoneIndex Index of the completed milestone
     */
    function completeMilestone(uint256 projectId, uint256 milestoneIndex)
        external
        onlyOwner
        nonReentrant
    {
        require(fundingExists[projectId], "Funding not initialized");
        Funding storage f = fundings[projectId];
        require(milestoneIndex < f.milestones.length, "Invalid milestone");

        Milestone storage milestone = f.milestones[milestoneIndex];
        require(!milestone.completed, "Already completed");
        require(f.totalRaised >= milestone.releaseAmount + f.totalReleased, "Insufficient funds");

        milestone.completed = true;
        milestone.fundsReleased = true;
        f.totalReleased += milestone.releaseAmount;

        emit MilestoneCompleted(projectId, milestoneIndex);

        ResearchRegistry.ResearchProject memory project = registry.getProject(projectId);
        uint256 fee = (milestone.releaseAmount * platformFeePercent) / 100;
        uint256 payout = milestone.releaseAmount - fee;
        totalFeesCollected += fee;

        (bool success, ) = project.researcher.call{value: payout}("");
        require(success, "Transfer to researcher failed");

        emit FundsReleased(projectId, milestoneIndex, payout);
    }

    /**
     * @notice Refund contributors if a project is rejected or cancelled
     * @param projectId The project to refund
     */
    function issueRefunds(uint256 projectId) external onlyOwner nonReentrant {
        require(fundingExists[projectId], "Funding not initialized");
        Funding storage f = fundings[projectId];

        address[] memory contributors = f.contributors;
        for (uint256 i = 0; i < contributors.length; i++) {
            address contributor = contributors[i];
            uint256 amount = f.contributions[contributor];
            if (amount > 0) {
                f.contributions[contributor] = 0;
                (bool success, ) = contributor.call{value: amount}("");
                require(success, "Refund failed");
                emit RefundIssued(projectId, contributor, amount);
            }
        }
        f.totalRaised = 0;
    }

    /**
     * @notice Withdraw collected platform fees
     */
    function withdrawFees(address to) external onlyOwner nonReentrant {
        require(totalFeesCollected > 0, "No fees");
        uint256 amount = totalFeesCollected;
        totalFeesCollected = 0;
        (bool success, ) = to.call{value: amount}("");
        require(success, "Fee withdrawal failed");
    }

    function setPlatformFee(uint256 feePercent) external onlyOwner {
        require(feePercent <= 10, "Fee too high");
        platformFeePercent = feePercent;
    }

    function getFundingInfo(uint256 projectId)
        external
        view
        returns (
            uint256 totalRaised,
            uint256 totalReleased,
            bool goalReached,
            uint256 milestoneCount
        )
    {
        require(fundingExists[projectId], "Funding not initialized");
        Funding storage f = fundings[projectId];
        return (f.totalRaised, f.totalReleased, f.goalReached, f.milestones.length);
    }

    function getMilestone(uint256 projectId, uint256 milestoneIndex)
        external
        view
        returns (Milestone memory)
    {
        require(fundingExists[projectId], "Funding not initialized");
        Funding storage f = fundings[projectId];
        require(milestoneIndex < f.milestones.length, "Invalid milestone");
        return f.milestones[milestoneIndex];
    }

    function getContribution(uint256 projectId, address contributor)
        external
        view
        returns (uint256)
    {
        return fundings[projectId].contributions[contributor];
    }

    function getContributors(uint256 projectId)
        external
        view
        returns (address[] memory)
    {
        return fundings[projectId].contributors;
    }
}
