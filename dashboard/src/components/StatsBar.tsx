
import {
  Files,
  Network,
  AlertTriangle,
  Unplug,
  Code2,
  Package,
} from "lucide-react";

import type {
  GraphStats,
} from "../types/graph";

export function StatsBar({
  stats,
}: {
  stats: GraphStats;
}) {
  const items = [
    {
      label: "Source Files",
      value: stats.totalFiles,
      icon: Files,
      color: "#38bdf8",
    },
    {
      label: "Dependencies",
      value: stats.totalEdges,
      icon: Network,
      color: "#a78bfa",
    },
    {
      label: "Circular Groups",
      value: stats.circularGroups,
      icon: AlertTriangle,
      color: "#f87171",
    },
    {
      label: "Isolated Files",
      value: stats.isolatedFiles,
      icon: Unplug,
      color: "#fbbf24",
    },
    {
      label: "Lines of Code",
      value: stats.totalLines,
      icon: Code2,
      color: "#34d399",
    },
    {
      label: "External Imports",
      value: stats.externalDependencies,
      icon: Package,
      color: "#94a3b8",
    },
  ];

  return (
    <section className="stats-bar">
      {items.map((item) => (
        <div
          className="stat-card"
          key={item.label}
        >
          <div className="stat-label">
            <item.icon
              size={16}
              color={item.color}
            />

            {item.label}
          </div>

          <strong style={{ color: item.color }}>
            {item.value.toLocaleString()}
          </strong>
        </div>
      ))}
    </section>
  );
}
