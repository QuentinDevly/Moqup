"use client";

interface ProgressBarProps {
  approved: number;
  total: number;
  brandColor?: string;
}

export default function ProgressBar({
  approved,
  total,
  brandColor = "#ff6600",
}: ProgressBarProps) {
  const percentage = total > 0 ? (approved / total) * 100 : 0;
  const isComplete = approved === total && total > 0;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-text">
          {approved}/{total} fichiers approuves
        </span>
        <span
          className="text-sm font-semibold"
          style={{ color: isComplete ? "#00d26a" : brandColor }}
        >
          {Math.round(percentage)}%
        </span>
      </div>
      <div className="h-2 bg-bg-subtle rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${percentage}%`,
            backgroundColor: isComplete ? "#00d26a" : brandColor,
            boxShadow: `0 0 10px ${isComplete ? "#00d26a" : brandColor}60`,
          }}
        />
      </div>
      {isComplete && (
        <div className="flex items-center gap-2 mt-3 text-success text-sm font-medium">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M13.5 4.5L6 12L2.5 8.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Tous les fichiers ont ete approuves !
        </div>
      )}
    </div>
  );
}
