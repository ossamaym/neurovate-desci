"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { UploadCloud, CheckCircle } from "lucide-react";

const CATEGORIES = ["Neuroscience", "Climate", "Medicine", "Agriculture", "Physics", "Other"];

interface FormState {
  title: string;
  category: string;
  region: string;
  fundingGoal: string;
  abstract: string;
  methodology: string;
  milestones: { description: string; amount: string }[];
}

const DEFAULT_FORM: FormState = {
  title: "",
  category: "",
  region: "",
  fundingGoal: "",
  abstract: "",
  methodology: "",
  milestones: [{ description: "", amount: "" }],
};

export default function SubmitPage() {
  const { address, isConnected } = useAccount();
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const updateMilestone = (index: number, field: "description" | "amount", value: string) => {
    const updated = [...form.milestones];
    updated[index] = { ...updated[index], [field]: value };
    setForm({ ...form, milestones: updated });
  };

  const addMilestone = () => {
    setForm({ ...form, milestones: [...form.milestones, { description: "", amount: "" }] });
  };

  const removeMilestone = (index: number) => {
    if (form.milestones.length === 1) return;
    setForm({ ...form, milestones: form.milestones.filter((_, i) => i !== index) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected) {
      setError("Please connect your wallet first.");
      return;
    }

    const totalMilestoneETH = form.milestones.reduce(
      (sum, m) => sum + parseFloat(m.amount || "0"),
      0
    );
    if (Math.abs(totalMilestoneETH - parseFloat(form.fundingGoal)) > 0.0001) {
      setError("Milestone amounts must sum to the total funding goal.");
      return;
    }

    setSubmitting(true);
    setError("");

    // In production: upload to IPFS, then call ResearchRegistry.submitProject()
    await new Promise((r) => setTimeout(r, 1500));

    setSubmitting(false);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
        <h2 className="text-3xl font-bold mb-2">Proposal Submitted!</h2>
        <p className="text-gray-400 mb-6">
          Your research proposal has been submitted for peer review. You will be
          notified when reviewers have scored your project.
        </p>
        <button onClick={() => { setForm(DEFAULT_FORM); setSubmitted(false); }} className="btn-primary">
          Submit Another
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-4xl font-bold mb-2">Submit Research Proposal</h1>
      <p className="text-gray-400 mb-8">
        Fill out your proposal. Your full document will be stored on IPFS for transparency.
      </p>

      {!isConnected && (
        <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-4 mb-6 text-yellow-300 text-sm">
          Connect your wallet to submit a proposal on-chain.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold border-b border-gray-800 pb-3">Project Details</h2>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Project Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Neural Plasticity in Malnutrition-Affected Children"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Region/Country *</label>
              <input
                required
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="e.g., Sub-Saharan Africa"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Total Funding Goal (ETH) *</label>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={form.fundingGoal}
              onChange={(e) => setForm({ ...form, fundingGoal: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="5.0"
            />
          </div>
        </div>

        {/* Abstract & Methodology */}
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold border-b border-gray-800 pb-3">Research Proposal</h2>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Abstract *</label>
            <textarea
              required
              rows={4}
              value={form.abstract}
              onChange={(e) => setForm({ ...form, abstract: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="Brief summary of your research project and its significance..."
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Methodology *</label>
            <textarea
              required
              rows={5}
              value={form.methodology}
              onChange={(e) => setForm({ ...form, methodology: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="Describe your research methodology, expected outcomes, and impact..."
            />
          </div>
        </div>

        {/* Milestones */}
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold border-b border-gray-800 pb-3">
            Milestones
            <span className="text-sm font-normal text-gray-400 ml-2">
              (Funds released per milestone)
            </span>
          </h2>
          {form.milestones.map((milestone, i) => (
            <div key={i} className="flex gap-3 items-start">
              <div className="flex-1 space-y-2">
                <input
                  required
                  value={milestone.description}
                  onChange={(e) => updateMilestone(i, "description", e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder={`Milestone ${i + 1} description`}
                />
                <div className="flex items-center gap-2">
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.001"
                    value={milestone.amount}
                    onChange={(e) => updateMilestone(i, "amount", e.target.value)}
                    className="w-32 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="ETH"
                  />
                  <span className="text-sm text-gray-400">ETH</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeMilestone(i)}
                className="text-red-400 hover:text-red-300 text-sm mt-2"
                disabled={form.milestones.length === 1}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addMilestone}
            className="text-primary-400 hover:text-primary-300 text-sm font-medium"
          >
            + Add Milestone
          </button>
        </div>

        {error && (
          <div className="bg-red-900/30 border border-red-700 rounded-lg p-3 text-red-300 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !isConnected}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {submitting ? (
            <>
              <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              Submitting...
            </>
          ) : (
            <>
              <UploadCloud className="w-4 h-4" />
              Submit Proposal
            </>
          )}
        </button>
      </form>
    </div>
  );
}
