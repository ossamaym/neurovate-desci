"use client";

import Link from "next/link";
import { MapPin, Star, Users } from "lucide-react";
import { PROJECT_STATUS_COLORS, PROJECT_STATUS_LABELS } from "@/lib/constants";
import type { ResearchProject } from "@/lib/types";

interface Props {
  project: ResearchProject;
}

export function ProjectCard({ project }: Props) {
  const progressPercent = Math.min(
    (project.totalRaised / project.fundingGoal) * 100,
    100
  );

  return (
    <div className="card hover:border-primary-500/40 transition-all duration-200 flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <span
          className={`badge ${PROJECT_STATUS_COLORS[project.status]}`}
        >
          {PROJECT_STATUS_LABELS[project.status]}
        </span>
        <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
          {project.category}
        </span>
      </div>

      {/* Title */}
      <h3 className="font-semibold text-base leading-snug mb-2 line-clamp-2">
        {project.title}
      </h3>

      {/* Abstract */}
      <p className="text-sm text-gray-400 leading-relaxed line-clamp-3 mb-4 flex-1">
        {project.abstract}
      </p>

      {/* Meta */}
      <div className="flex flex-wrap gap-3 text-xs text-gray-500 mb-4">
        <span className="flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5" /> {project.region}
        </span>
        {project.peerReviewCount > 0 && (
          <span className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-yellow-400" />
            {project.reviewScore}/100 ({project.peerReviewCount} reviews)
          </span>
        )}
      </div>

      {/* Funding progress */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>{project.totalRaised} ETH raised</span>
          <span>{project.fundingGoal} ETH goal</span>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-2">
          <div
            className="bg-primary-500 h-2 rounded-full transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="text-xs text-gray-500 mt-1">{progressPercent.toFixed(0)}% funded</p>
      </div>

      {/* Action */}
      {(project.status === "Active" || project.status === "Approved") && (
        <button className="btn-primary w-full text-sm">
          Fund This Research
        </button>
      )}
      {project.status === "Completed" && (
        <Link
          href={`https://ipfs.io/ipfs/${project.ipfsHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary w-full text-sm text-center"
        >
          View Results on IPFS
        </Link>
      )}
    </div>
  );
}
