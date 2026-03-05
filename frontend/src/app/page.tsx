import Link from "next/link";
import { FlaskConical, Globe2, Users, Coins, ArrowRight, CheckCircle } from "lucide-react";

const stats = [
  { label: "Researchers Funded", value: "248+" },
  { label: "Countries Reached", value: "62" },
  { label: "ETH Distributed", value: "1,840" },
  { label: "Active Projects", value: "93" },
];

const features = [
  {
    icon: FlaskConical,
    title: "Submit Research",
    description:
      "Scientists register projects with full proposals stored on IPFS. Peer reviewers evaluate quality before funding opens.",
  },
  {
    icon: Globe2,
    title: "Global Access",
    description:
      "No geographic restrictions. Researchers from underserved regions compete on merit, not institutional prestige.",
  },
  {
    icon: Users,
    title: "DAO Governance",
    description:
      "NVT token holders vote on funding proposals and milestone releases. Science decisions made by the community.",
  },
  {
    icon: Coins,
    title: "Milestone Funding",
    description:
      "Funds released in stages as researchers hit verified milestones. Accountability built into every grant.",
  },
];

const howItWorks = [
  "Researcher submits proposal with IPFS-stored documentation",
  "Peer reviewers score the project (min. 3 reviews required)",
  "Community creates a DAO proposal to fund approved projects",
  "NVT holders vote — 60% approval + 10% quorum required",
  "Funders contribute ETH; milestones unlock staged payouts",
];

export default function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="pt-24 pb-20 text-center">
        <div className="inline-flex items-center gap-2 bg-accent-600/20 text-accent-400 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
          <span className="w-2 h-2 rounded-full bg-accent-400 animate-pulse" />
          DeSci on Ethereum
        </div>
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight mb-6">
          Science Funding,{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-500 to-accent-500">
            Decentralized
          </span>
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
          NeuroVate DeSci removes gatekeepers from scientific funding. Any
          researcher, anywhere in the world, can propose, get peer-reviewed, and
          receive community-backed grants — transparently on-chain.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/projects" className="btn-primary flex items-center justify-center gap-2">
            Explore Projects <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/submit" className="btn-secondary">
            Submit Research
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-6 py-16 border-y border-gray-800">
        {stats.map((stat) => (
          <div key={stat.label} className="text-center">
            <div className="text-4xl font-bold text-white mb-1">{stat.value}</div>
            <div className="text-sm text-gray-400">{stat.label}</div>
          </div>
        ))}
      </section>

      {/* Features */}
      <section className="py-20">
        <h2 className="text-3xl font-bold text-center mb-12">
          How NeuroVate Works
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <div key={f.title} className="card hover:border-primary-500/50 transition-colors">
              <f.icon className="w-8 h-8 text-primary-400 mb-4" />
              <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works Steps */}
      <section className="py-16 card mb-16">
        <h2 className="text-2xl font-bold mb-8 text-center">Step-by-Step Process</h2>
        <ol className="space-y-4 max-w-2xl mx-auto">
          {howItWorks.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-primary-400 mt-0.5 flex-shrink-0" />
              <span className="text-gray-300">
                <span className="text-primary-400 font-semibold">Step {i + 1}:</span>{" "}
                {step}
              </span>
            </li>
          ))}
        </ol>
        <div className="text-center mt-10">
          <Link href="/submit" className="btn-primary">
            Start Your Research Journey
          </Link>
        </div>
      </section>
    </div>
  );
}
