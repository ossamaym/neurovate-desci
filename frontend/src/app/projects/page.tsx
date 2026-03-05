"use client";

import { useState } from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { PROJECT_STATUS_LABELS, SAMPLE_PROJECTS } from "@/lib/constants";
import type { ProjectStatus } from "@/lib/types";

const CATEGORIES = ["All", "Neuroscience", "Climate", "Medicine", "Agriculture", "Physics"];

export default function ProjectsPage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState<"All" | ProjectStatus>("All");

  const filtered = SAMPLE_PROJECTS.filter((p) => {
    const categoryMatch = selectedCategory === "All" || p.category === selectedCategory;
    const statusMatch = selectedStatus === "All" || p.status === selectedStatus;
    return categoryMatch && statusMatch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-4xl font-bold mb-2">Research Projects</h1>
      <p className="text-gray-400 mb-8">
        Browse and fund scientific research from researchers worldwide
      </p>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                selectedCategory === cat
                  ? "bg-primary-600 text-white"
                  : "bg-gray-800 text-gray-300 hover:bg-gray-700"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as "All" | ProjectStatus)}
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="All">All Statuses</option>
          {Object.entries(PROJECT_STATUS_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          No projects match the selected filters.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
