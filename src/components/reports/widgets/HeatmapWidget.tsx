"use client";

import { useMemo } from "react";
import type { ReportData } from "@/lib/reports-types";

interface HeatmapWidgetProps {
  title: string;
  data: ReportData;
  settings?: {
    color?: string;
  };
}

const DAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function HeatmapWidget({ title, data }: HeatmapWidgetProps) {
  // Organize heatmap data into a 2D grid
  const { grid, maxValue } = useMemo(() => {
    const grid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
    let maxVal = 0;

    data.heatmapData.forEach((item) => {
      grid[item.day][item.hour] = item.value;
      maxVal = Math.max(maxVal, item.value);
    });

    return { grid, maxValue: maxVal };
  }, [data.heatmapData]);

  // Get color intensity based on value
  const getColor = (value: number): string => {
    if (value === 0) return "bg-bg-subtle";
    if (maxValue === 0) return "bg-bg-subtle";

    const intensity = value / maxValue;

    if (intensity < 0.2) return "bg-orange/20";
    if (intensity < 0.4) return "bg-orange/40";
    if (intensity < 0.6) return "bg-orange/60";
    if (intensity < 0.8) return "bg-orange/80";
    return "bg-orange";
  };

  // Calculate totals for summary
  const totalActivity = useMemo(() => {
    return data.heatmapData.reduce((sum, item) => sum + item.value, 0);
  }, [data.heatmapData]);

  const peakHour = useMemo(() => {
    if (data.heatmapData.length === 0) return null;
    const hourTotals = Array(24).fill(0);
    data.heatmapData.forEach((item) => {
      hourTotals[item.hour] += item.value;
    });
    const maxHour = hourTotals.indexOf(Math.max(...hourTotals));
    return maxHour;
  }, [data.heatmapData]);

  const peakDay = useMemo(() => {
    if (data.heatmapData.length === 0) return null;
    const dayTotals = Array(7).fill(0);
    data.heatmapData.forEach((item) => {
      dayTotals[item.day] += item.value;
    });
    const maxDay = dayTotals.indexOf(Math.max(...dayTotals));
    return DAYS[maxDay];
  }, [data.heatmapData]);

  if (totalActivity === 0) {
    return (
      <div className="h-full p-4 flex flex-col">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-text">{title}</h3>
        </div>
        <div className="flex-1 flex items-center justify-center text-text-muted">
          <div className="text-center">
            <svg
              width="40"
              height="40"
              viewBox="0 0 48 48"
              fill="none"
              className="mx-auto mb-2 opacity-50"
            >
              <rect x="4" y="4" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="20" y="4" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="36" y="4" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="4" y="20" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="20" y="20" width="8" height="8" rx="2" fill="currentColor" opacity="0.3" />
              <rect x="36" y="20" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="4" y="36" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="20" y="36" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
              <rect x="36" y="36" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
            </svg>
            <p className="text-sm">Aucune activite</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full p-4 flex flex-col">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <h3 className="text-base font-semibold text-text">{title}</h3>
          <p className="text-xs text-text-muted mt-0.5">Activite par jour et heure</p>
        </div>
        <div className="text-right text-xs text-text-muted">
          <p>
            Pic: <span className="text-orange font-medium">{peakDay}</span> a{" "}
            <span className="text-orange font-medium">{peakHour}h</span>
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="min-w-[500px]">
          {/* Hour labels */}
          <div className="flex mb-1 ml-10">
            {HOURS.filter((h) => h % 3 === 0).map((hour) => (
              <div
                key={hour}
                className="text-[10px] text-text-muted"
                style={{ width: `${(100 / 8)}%`, marginLeft: hour === 0 ? 0 : undefined }}
              >
                {hour}h
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="space-y-1">
            {DAYS.map((day, dayIndex) => (
              <div key={day} className="flex items-center gap-2">
                <div className="w-8 text-xs text-text-muted text-right shrink-0">{day}</div>
                <div className="flex-1 flex gap-px">
                  {HOURS.map((hour) => (
                    <div
                      key={`${day}-${hour}`}
                      className={`flex-1 aspect-square rounded-sm ${getColor(
                        grid[dayIndex][hour]
                      )} transition-colors hover:ring-2 hover:ring-orange/50 cursor-pointer`}
                      title={`${day} ${hour}h: ${grid[dayIndex][hour]} activites`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-end gap-2 mt-3">
            <span className="text-xs text-text-muted">Moins</span>
            <div className="flex gap-px">
              <div className="w-3 h-3 rounded-sm bg-bg-subtle" />
              <div className="w-3 h-3 rounded-sm bg-orange/20" />
              <div className="w-3 h-3 rounded-sm bg-orange/40" />
              <div className="w-3 h-3 rounded-sm bg-orange/60" />
              <div className="w-3 h-3 rounded-sm bg-orange" />
            </div>
            <span className="text-xs text-text-muted">Plus</span>
          </div>
        </div>
      </div>
    </div>
  );
}
