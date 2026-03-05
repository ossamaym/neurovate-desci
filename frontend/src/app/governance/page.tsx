"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { Vote, Clock, CheckCircle2, XCircle } from "lucide-react";
import { SAMPLE_PROPOSALS } from "@/lib/constants";
import type { Proposal } from "@/lib/types";

function ProposalCard({ proposal }: { proposal: Proposal }) {
  const { isConnected } = useAccount();
  const [voted, setVoted] = useState(false);

  const totalVotes = proposal.votesFor + proposal.votesAgainst;
  const forPercent = totalVotes > 0 ? (proposal.votesFor / totalVotes) * 100 : 0;
  const isActive = proposal.status === "Active";

  const castVote = async (support: boolean) => {
    if (!isConnected) return alert("Connect your wallet to vote.");
    // In production: call NeuroVateDAO.castVote(proposalId, support)
    setVoted(true);
  };

  const statusColor = {
    Active: "bg-green-500/20 text-green-400",
    Passed: "bg-blue-500/20 text-blue-400",
    Rejected: "bg-red-500/20 text-red-400",
    Executed: "bg-purple-500/20 text-purple-400",
    Cancelled: "bg-gray-500/20 text-gray-400",
  }[proposal.status];

  return (
    <div className="card">
      <div className="flex items-start justify-between mb-3">
        <div>
          <span className={`badge ${statusColor} mb-2`}>{proposal.status}</span>
          <h3 className="font-semibold text-lg">{proposal.description}</h3>
          <p className="text-sm text-gray-400 mt-1">Type: {proposal.proposalType}</p>
        </div>
        <span className="text-xs text-gray-500">#{proposal.id}</span>
      </div>

      {/* Vote bars */}
      <div className="my-4">
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>For: {proposal.votesFor.toLocaleString()} NVT</span>
          <span>Against: {proposal.votesAgainst.toLocaleString()} NVT</span>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-2.5">
          <div
            className="bg-primary-500 h-2.5 rounded-full transition-all"
            style={{ width: `${forPercent}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>{forPercent.toFixed(1)}% For</span>
          <span>Quorum: 10%</span>
        </div>
      </div>

      {/* Deadline */}
      <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-4">
        <Clock className="w-3.5 h-3.5" />
        <span>Deadline: {new Date(proposal.votingDeadline).toLocaleDateString()}</span>
      </div>

      {/* Vote buttons */}
      {isActive && !voted && (
        <div className="flex gap-3">
          <button
            onClick={() => castVote(true)}
            className="flex-1 flex items-center justify-center gap-1.5 bg-green-600/20 hover:bg-green-600/30 text-green-400 border border-green-700 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" /> Vote For
          </button>
          <button
            onClick={() => castVote(false)}
            className="flex-1 flex items-center justify-center gap-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-700 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
          >
            <XCircle className="w-4 h-4" /> Vote Against
          </button>
        </div>
      )}
      {voted && (
        <p className="text-sm text-green-400 text-center font-medium">Vote recorded!</p>
      )}
    </div>
  );
}

export default function GovernancePage() {
  const [filter, setFilter] = useState<"All" | Proposal["status"]>("All");

  const filtered = SAMPLE_PROPOSALS.filter(
    (p) => filter === "All" || p.status === filter
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center gap-3 mb-2">
        <Vote className="w-8 h-8 text-primary-400" />
        <h1 className="text-4xl font-bold">Governance</h1>
      </div>
      <p className="text-gray-400 mb-8">
        Vote on funding proposals and milestone releases. Hold NVT tokens to participate.
      </p>

      {/* Filter */}
      <div className="flex flex-wrap gap-2 mb-8">
        {(["All", "Active", "Passed", "Rejected", "Executed"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === s
                ? "bg-primary-600 text-white"
                : "bg-gray-800 text-gray-300 hover:bg-gray-700"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {filtered.map((p) => (
          <ProposalCard key={p.id} proposal={p} />
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-16 text-gray-500">No proposals found.</div>
        )}
      </div>
    </div>
  );
}
