"use client";

export type FilterStatus = "all" | "review" | "approved" | "rejected";

interface FileStatusFilterProps {
  activeFilter: FilterStatus;
  onFilterChange: (filter: FilterStatus) => void;
  counts: {
    all: number;
    review: number;
    approved: number;
    rejected: number;
  };
  brandColor?: string;
}

export default function FileStatusFilter({
  activeFilter,
  onFilterChange,
  counts,
  brandColor = "#ff6600",
}: FileStatusFilterProps) {
  const filters: { key: FilterStatus; label: string; color?: string }[] = [
    { key: "all", label: "Tous" },
    { key: "review", label: "A reviewer", color: "#ffcc00" },
    { key: "approved", label: "Approuves", color: "#00d26a" },
    { key: "rejected", label: "Modifications", color: "#ff3b30" },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => {
        const isActive = activeFilter === filter.key;
        const count = counts[filter.key];

        return (
          <button
            key={filter.key}
            onClick={() => onFilterChange(filter.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
              isActive
                ? "text-black shadow-lg"
                : "bg-bg-subtle text-text-secondary hover:bg-bg-elevated"
            }`}
            style={
              isActive
                ? {
                    backgroundColor: filter.color || brandColor,
                    boxShadow: `0 4px 15px ${filter.color || brandColor}40`,
                  }
                : undefined
            }
          >
            {filter.label}
            <span
              className={`text-xs px-1.5 py-0.5 rounded-full ${
                isActive ? "bg-black/20" : "bg-bg-card"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
