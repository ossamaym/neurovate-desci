// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title ResearchRegistry
 * @notice Registry for research projects on the NeuroVate DeSci platform.
 *         Scientists from underserved regions register their research here
 *         before applying for funding.
 */
contract ResearchRegistry is Ownable, ReentrancyGuard {
    enum ProjectStatus { Submitted, UnderReview, Approved, Rejected, Active, Completed }

    struct ResearchProject {
        uint256 id;
        address researcher;
        string title;
        string ipfsHash;       // IPFS CID for full project proposal
        string category;       // e.g., "Neuroscience", "Climate", "Medicine"
        string region;         // Researcher's region/country
        uint256 fundingGoal;   // in wei
        uint256 submittedAt;
        ProjectStatus status;
        uint256 reviewScore;   // 0-100, set after peer review
        uint256 peerReviewCount;
    }

    uint256 public projectCount;
    mapping(uint256 => ResearchProject) public projects;
    mapping(address => uint256[]) public researcherProjects;
    mapping(address => bool) public isReviewer;

    // Review records: projectId => reviewer => score
    mapping(uint256 => mapping(address => uint256)) public reviewScores;
    mapping(uint256 => address[]) public projectReviewers;

    event ProjectSubmitted(uint256 indexed id, address indexed researcher, string title);
    event ProjectStatusUpdated(uint256 indexed id, ProjectStatus status);
    event ReviewSubmitted(uint256 indexed projectId, address indexed reviewer, uint256 score);
    event ReviewerAdded(address indexed reviewer);
    event ReviewerRemoved(address indexed reviewer);

    modifier onlyReviewer() {
        require(isReviewer[msg.sender] || owner() == msg.sender, "Not a reviewer");
        _;
    }

    constructor(address initialOwner) Ownable(initialOwner) {}

    /**
     * @notice Submit a new research project for review
     * @param title Short project title
     * @param ipfsHash IPFS CID pointing to the full proposal document
     * @param category Research category
     * @param region Researcher's region
     * @param fundingGoal Requested funding in wei
     */
    function submitProject(
        string calldata title,
        string calldata ipfsHash,
        string calldata category,
        string calldata region,
        uint256 fundingGoal
    ) external nonReentrant returns (uint256) {
        require(bytes(title).length > 0, "Title required");
        require(bytes(ipfsHash).length > 0, "IPFS hash required");
        require(fundingGoal > 0, "Funding goal must be > 0");

        uint256 id = ++projectCount;
        projects[id] = ResearchProject({
            id: id,
            researcher: msg.sender,
            title: title,
            ipfsHash: ipfsHash,
            category: category,
            region: region,
            fundingGoal: fundingGoal,
            submittedAt: block.timestamp,
            status: ProjectStatus.Submitted,
            reviewScore: 0,
            peerReviewCount: 0
        });

        researcherProjects[msg.sender].push(id);
        emit ProjectSubmitted(id, msg.sender, title);
        return id;
    }

    /**
     * @notice Submit a peer review score for a project
     * @param projectId The project to review
     * @param score Score from 0-100
     */
    function submitReview(uint256 projectId, uint256 score)
        external
        onlyReviewer
        nonReentrant
    {
        require(projectId > 0 && projectId <= projectCount, "Invalid project");
        require(score <= 100, "Score must be 0-100");
        require(reviewScores[projectId][msg.sender] == 0, "Already reviewed");

        ResearchProject storage project = projects[projectId];
        require(
            project.status == ProjectStatus.Submitted || project.status == ProjectStatus.UnderReview,
            "Not open for review"
        );

        if (project.status == ProjectStatus.Submitted) {
            project.status = ProjectStatus.UnderReview;
        }

        reviewScores[projectId][msg.sender] = score;
        projectReviewers[projectId].push(msg.sender);
        project.peerReviewCount++;

        // Recalculate average score
        uint256 total = 0;
        address[] storage reviewers = projectReviewers[projectId];
        for (uint256 i = 0; i < reviewers.length; i++) {
            total += reviewScores[projectId][reviewers[i]];
        }
        project.reviewScore = total / reviewers.length;

        emit ReviewSubmitted(projectId, msg.sender, score);

        // Auto-approve if avg score >= 70 with at least 3 reviews
        if (project.peerReviewCount >= 3 && project.reviewScore >= 70) {
            project.status = ProjectStatus.Approved;
            emit ProjectStatusUpdated(projectId, ProjectStatus.Approved);
        }
    }

    /**
     * @notice Manually update project status (admin override)
     */
    function updateProjectStatus(uint256 projectId, ProjectStatus status)
        external
        onlyOwner
    {
        require(projectId > 0 && projectId <= projectCount, "Invalid project");
        projects[projectId].status = status;
        emit ProjectStatusUpdated(projectId, status);
    }

    function addReviewer(address reviewer) external onlyOwner {
        isReviewer[reviewer] = true;
        emit ReviewerAdded(reviewer);
    }

    function removeReviewer(address reviewer) external onlyOwner {
        isReviewer[reviewer] = false;
        emit ReviewerRemoved(reviewer);
    }

    function getProject(uint256 id) external view returns (ResearchProject memory) {
        require(id > 0 && id <= projectCount, "Invalid project");
        return projects[id];
    }

    function getResearcherProjects(address researcher)
        external
        view
        returns (uint256[] memory)
    {
        return researcherProjects[researcher];
    }

    function getProjectReviewers(uint256 projectId)
        external
        view
        returns (address[] memory)
    {
        return projectReviewers[projectId];
    }
}
