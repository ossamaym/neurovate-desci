// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./NeuroVateToken.sol";
import "./ResearchRegistry.sol";
import "./FundingPool.sol";

/**
 * @title NeuroVateDAO
 * @notice On-chain governance for funding decisions.
 *         NVT token holders create and vote on proposals for
 *         approving projects, releasing milestones, and platform upgrades.
 */
contract NeuroVateDAO is Ownable, ReentrancyGuard {
    NeuroVateToken public immutable token;
    ResearchRegistry public immutable registry;
    FundingPool public immutable fundingPool;

    enum ProposalType { FundProject, ReleaseMilestone, PlatformUpdate }
    enum ProposalStatus { Active, Passed, Rejected, Executed, Cancelled }

    struct Proposal {
        uint256 id;
        ProposalType proposalType;
        ProposalStatus status;
        address proposer;
        string description;
        uint256 targetProjectId;
        uint256 targetMilestoneIndex;
        uint256 votesFor;
        uint256 votesAgainst;
        uint256 createdAt;
        uint256 votingDeadline;
        bool executed;
    }

    uint256 public proposalCount;
    uint256 public votingPeriod = 7 days;
    uint256 public quorumPercent = 10;    // 10% of total supply must vote
    uint256 public passThresholdPercent = 60; // 60% of votes must be FOR

    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => mapping(address => uint256)) public voteWeight;

    event ProposalCreated(uint256 indexed id, ProposalType proposalType, address proposer);
    event VoteCast(uint256 indexed proposalId, address indexed voter, bool support, uint256 weight);
    event ProposalExecuted(uint256 indexed id);
    event ProposalCancelled(uint256 indexed id);
    event VotingPeriodUpdated(uint256 newPeriod);

    modifier proposalExists(uint256 proposalId) {
        require(proposalId > 0 && proposalId <= proposalCount, "Invalid proposal");
        _;
    }

    constructor(
        address tokenAddress,
        address registryAddress,
        address fundingPoolAddress,
        address initialOwner
    ) Ownable(initialOwner) {
        token = NeuroVateToken(tokenAddress);
        registry = ResearchRegistry(registryAddress);
        fundingPool = FundingPool(fundingPoolAddress);
    }

    /**
     * @notice Create a proposal to fund a research project
     * @param projectId The registry project ID
     * @param description Proposal rationale
     */
    function proposeFundProject(
        uint256 projectId,
        string calldata description
    ) external returns (uint256) {
        require(token.balanceOf(msg.sender) >= 100 * 10 ** 18, "Need 100 NVT to propose");

        ResearchRegistry.ResearchProject memory project = registry.getProject(projectId);
        require(
            project.status == ResearchRegistry.ProjectStatus.Approved,
            "Project not approved"
        );

        return _createProposal(
            ProposalType.FundProject,
            description,
            projectId,
            0
        );
    }

    /**
     * @notice Create a proposal to release a milestone payment
     * @param projectId The funded project
     * @param milestoneIndex The milestone index to release
     * @param description Evidence of milestone completion
     */
    function proposeMilestoneRelease(
        uint256 projectId,
        uint256 milestoneIndex,
        string calldata description
    ) external returns (uint256) {
        require(token.balanceOf(msg.sender) >= 100 * 10 ** 18, "Need 100 NVT to propose");

        return _createProposal(
            ProposalType.ReleaseMilestone,
            description,
            projectId,
            milestoneIndex
        );
    }

    function _createProposal(
        ProposalType proposalType,
        string memory description,
        uint256 projectId,
        uint256 milestoneIndex
    ) internal returns (uint256) {
        uint256 id = ++proposalCount;
        proposals[id] = Proposal({
            id: id,
            proposalType: proposalType,
            status: ProposalStatus.Active,
            proposer: msg.sender,
            description: description,
            targetProjectId: projectId,
            targetMilestoneIndex: milestoneIndex,
            votesFor: 0,
            votesAgainst: 0,
            createdAt: block.timestamp,
            votingDeadline: block.timestamp + votingPeriod,
            executed: false
        });

        emit ProposalCreated(id, proposalType, msg.sender);
        return id;
    }

    /**
     * @notice Cast a vote on a proposal
     * @param proposalId The proposal to vote on
     * @param support true = FOR, false = AGAINST
     */
    function castVote(uint256 proposalId, bool support)
        external
        proposalExists(proposalId)
        nonReentrant
    {
        Proposal storage proposal = proposals[proposalId];
        require(proposal.status == ProposalStatus.Active, "Proposal not active");
        require(block.timestamp <= proposal.votingDeadline, "Voting period ended");
        require(!hasVoted[proposalId][msg.sender], "Already voted");

        uint256 weight = token.balanceOf(msg.sender);
        require(weight > 0, "No voting power");

        hasVoted[proposalId][msg.sender] = true;
        voteWeight[proposalId][msg.sender] = weight;

        if (support) {
            proposal.votesFor += weight;
        } else {
            proposal.votesAgainst += weight;
        }

        emit VoteCast(proposalId, msg.sender, support, weight);
    }

    /**
     * @notice Execute a passed proposal after voting ends
     * @param proposalId The proposal to execute
     */
    function executeProposal(uint256 proposalId)
        external
        proposalExists(proposalId)
        nonReentrant
    {
        Proposal storage proposal = proposals[proposalId];
        require(proposal.status == ProposalStatus.Active, "Not active");
        require(block.timestamp > proposal.votingDeadline, "Voting still active");
        require(!proposal.executed, "Already executed");

        uint256 totalVotes = proposal.votesFor + proposal.votesAgainst;
        uint256 totalSupply = token.totalSupply();
        uint256 quorumRequired = (totalSupply * quorumPercent) / 100;

        if (totalVotes < quorumRequired) {
            proposal.status = ProposalStatus.Rejected;
            return;
        }

        uint256 supportPercent = (proposal.votesFor * 100) / totalVotes;
        if (supportPercent < passThresholdPercent) {
            proposal.status = ProposalStatus.Rejected;
            return;
        }

        proposal.status = ProposalStatus.Passed;
        proposal.executed = true;

        if (proposal.proposalType == ProposalType.FundProject) {
            registry.updateProjectStatus(
                proposal.targetProjectId,
                ResearchRegistry.ProjectStatus.Active
            );
        } else if (proposal.proposalType == ProposalType.ReleaseMilestone) {
            fundingPool.completeMilestone(
                proposal.targetProjectId,
                proposal.targetMilestoneIndex
            );
        }

        emit ProposalExecuted(proposalId);
    }

    function cancelProposal(uint256 proposalId)
        external
        proposalExists(proposalId)
    {
        Proposal storage proposal = proposals[proposalId];
        require(
            msg.sender == proposal.proposer || msg.sender == owner(),
            "Not authorized"
        );
        require(proposal.status == ProposalStatus.Active, "Not active");
        proposal.status = ProposalStatus.Cancelled;
        emit ProposalCancelled(proposalId);
    }

    function setVotingPeriod(uint256 newPeriod) external onlyOwner {
        require(newPeriod >= 1 days && newPeriod <= 30 days, "Period out of range");
        votingPeriod = newPeriod;
        emit VotingPeriodUpdated(newPeriod);
    }

    function setQuorumPercent(uint256 percent) external onlyOwner {
        require(percent <= 50, "Quorum too high");
        quorumPercent = percent;
    }

    function setPassThreshold(uint256 percent) external onlyOwner {
        require(percent > 50 && percent <= 100, "Invalid threshold");
        passThresholdPercent = percent;
    }

    function getProposal(uint256 proposalId)
        external
        view
        returns (Proposal memory)
    {
        require(proposalId > 0 && proposalId <= proposalCount, "Invalid proposal");
        return proposals[proposalId];
    }

    function getVoteStatus(uint256 proposalId, address voter)
        external
        view
        returns (bool voted, uint256 weight)
    {
        return (hasVoted[proposalId][voter], voteWeight[proposalId][voter]);
    }
}
