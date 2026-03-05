export type ProjectStatus =
  | "Submitted"
  | "UnderReview"
  | "Approved"
  | "Rejected"
  | "Active"
  | "Completed";

export interface ResearchProject {
  id: number;
  researcher: string;
  title: string;
  ipfsHash: string;
  category: string;
  region: string;
  fundingGoal: number; // in ETH
  totalRaised: number; // in ETH
  submittedAt: string;
  status: ProjectStatus;
  reviewScore: number;
  peerReviewCount: number;
  abstract: string;
}

export type ProposalStatus = "Active" | "Passed" | "Rejected" | "Executed" | "Cancelled";
export type ProposalType = "FundProject" | "ReleaseMilestone" | "PlatformUpdate";

export interface Proposal {
  id: number;
  proposalType: ProposalType;
  status: ProposalStatus;
  proposer: string;
  description: string;
  targetProjectId: number;
  votesFor: number;
  votesAgainst: number;
  votingDeadline: string;
}

export interface Milestone {
  description: string;
  releaseAmount: number; // in ETH
  completed: boolean;
  fundsReleased: boolean;
}
