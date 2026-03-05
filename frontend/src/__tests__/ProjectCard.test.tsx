import { render, screen } from "@testing-library/react";
import { ProjectCard } from "@/components/ProjectCard";
import type { ResearchProject } from "@/lib/types";

const mockProject: ResearchProject = {
  id: 1,
  researcher: "0x1234...abcd",
  title: "Test Research Project",
  ipfsHash: "QmTest123",
  category: "Neuroscience",
  region: "Sub-Saharan Africa",
  fundingGoal: 5.0,
  totalRaised: 2.5,
  submittedAt: "2025-10-01",
  status: "Active",
  reviewScore: 85,
  peerReviewCount: 4,
  abstract: "A test abstract for the research project.",
};

describe("ProjectCard", () => {
  it("renders project title", () => {
    render(<ProjectCard project={mockProject} />);
    expect(screen.getByText("Test Research Project")).toBeInTheDocument();
  });

  it("renders project status badge", () => {
    render(<ProjectCard project={mockProject} />);
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("renders funding progress", () => {
    render(<ProjectCard project={mockProject} />);
    expect(screen.getByText("2.5 ETH raised")).toBeInTheDocument();
    expect(screen.getByText("5 ETH goal")).toBeInTheDocument();
  });

  it("renders region", () => {
    render(<ProjectCard project={mockProject} />);
    expect(screen.getByText("Sub-Saharan Africa")).toBeInTheDocument();
  });

  it("renders fund button for active projects", () => {
    render(<ProjectCard project={mockProject} />);
    expect(screen.getByText("Fund This Research")).toBeInTheDocument();
  });

  it("renders IPFS link for completed projects", () => {
    const completedProject = { ...mockProject, status: "Completed" as const };
    render(<ProjectCard project={completedProject} />);
    expect(screen.getByText("View Results on IPFS")).toBeInTheDocument();
  });

  it("shows review score when reviews exist", () => {
    render(<ProjectCard project={mockProject} />);
    expect(screen.getByText(/85\/100/)).toBeInTheDocument();
  });
});
