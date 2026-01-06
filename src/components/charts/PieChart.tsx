"use client";

import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

interface DataPoint {
  name: string;
  value: number;
  color?: string;
  [key: string]: string | number | undefined;
}

interface PieChartProps {
  data: DataPoint[];
  height?: number;
  showLegend?: boolean;
  showLabels?: boolean;
  innerRadius?: number;
  outerRadius?: number;
  formatTooltip?: (value: number) => string;
}

const DEFAULT_COLORS = [
  "#ff6600",
  "#22c55e",
  "#3b82f6",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
];

export default function PieChart({
  data,
  height = 300,
  showLegend = true,
  showLabels = false,
  innerRadius = 60,
  outerRadius = 100,
  formatTooltip,
}: PieChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  const defaultFormatTooltip = (value: number) => {
    const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
    return `${value.toLocaleString("fr-FR")} (${percentage}%)`;
  };

  const renderCustomLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius: labelInnerRadius,
    outerRadius: labelOuterRadius,
    percent,
  }: {
    cx?: number;
    cy?: number;
    midAngle?: number;
    innerRadius?: number;
    outerRadius?: number;
    percent?: number;
  }) => {
    if (!cx || !cy || !midAngle || !labelInnerRadius || !labelOuterRadius || !percent) return null;
    if (percent < 0.05) return null;

    const RADIAN = Math.PI / 180;
    const radius = labelInnerRadius + (labelOuterRadius - labelInnerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={12}
        fontWeight={600}
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  const renderLegend = (props: { payload?: readonly { value?: string; color?: string }[] }) => {
    const { payload } = props;
    if (!payload) return null;

    return (
      <div className="flex flex-wrap justify-center gap-4 mt-4">
        {payload.map((entry, index) => {
          const item = data[index];
          return (
            <div key={`legend-${index}`} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-sm text-text-secondary">
                {entry.value}
              </span>
              <span className="text-sm font-medium text-text">
                {item?.value?.toLocaleString("fr-FR") || 0}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  if (total === 0) {
    return (
      <div
        className="w-full flex items-center justify-center text-text-muted"
        style={{ height }}
      >
        <div className="text-center">
          <svg
            width="48"
            height="48"
            viewBox="0 0 48 48"
            fill="none"
            className="mx-auto mb-3 opacity-50"
          >
            <circle
              cx="24"
              cy="24"
              r="20"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
          </svg>
          <p className="text-sm">Aucune donnee</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <Pie
            data={data}
            cx="50%"
            cy="45%"
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            paddingAngle={2}
            dataKey="value"
            label={showLabels ? renderCustomLabel : undefined}
            labelLine={false}
          >
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
                stroke="var(--bg-card)"
                strokeWidth={2}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
              padding: "12px 16px",
            }}
            labelStyle={{
              color: "var(--text)",
              fontWeight: 600,
              marginBottom: "4px",
            }}
            itemStyle={{
              color: "var(--text-secondary)",
              fontSize: "14px",
            }}
            formatter={(value: number | undefined) => [
              (formatTooltip || defaultFormatTooltip)(value ?? 0),
              "",
            ]}
          />
          {showLegend && <Legend content={renderLegend} />}
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
}
