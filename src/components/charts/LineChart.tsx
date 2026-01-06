"use client";

import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface DataPoint {
  [key: string]: string | number;
}

interface LineConfig {
  dataKey: string;
  name: string;
  color: string;
  strokeWidth?: number;
}

interface LineChartProps {
  data: DataPoint[];
  lines: LineConfig[];
  xAxisKey: string;
  height?: number;
  showGrid?: boolean;
  showLegend?: boolean;
  formatXAxis?: (value: string) => string;
  formatTooltip?: (value: number) => string;
}

export default function LineChart({
  data,
  lines,
  xAxisKey,
  height = 300,
  showGrid = true,
  showLegend = true,
  formatXAxis,
  formatTooltip,
}: LineChartProps) {
  const defaultFormatXAxis = (value: string) => {
    // Format date as "12 Jan"
    const date = new Date(value);
    if (isNaN(date.getTime())) return value;
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  };

  const defaultFormatTooltip = (value: number) => {
    return value.toLocaleString("fr-FR");
  };

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart
          data={data}
          margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
        >
          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              vertical={false}
            />
          )}
          <XAxis
            dataKey={xAxisKey}
            tickFormatter={formatXAxis || defaultFormatXAxis}
            stroke="var(--text-muted)"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            dy={10}
          />
          <YAxis
            stroke="var(--text-muted)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => value.toLocaleString("fr-FR")}
            width={40}
          />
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
              marginBottom: "8px",
            }}
            itemStyle={{
              color: "var(--text-secondary)",
              fontSize: "14px",
              padding: "2px 0",
            }}
            labelFormatter={formatXAxis || defaultFormatXAxis}
            formatter={(value: number | undefined) => [
              (formatTooltip || defaultFormatTooltip)(value ?? 0),
              "",
            ]}
          />
          {showLegend && (
            <Legend
              wrapperStyle={{
                paddingTop: "20px",
              }}
              formatter={(value) => (
                <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>
                  {value}
                </span>
              )}
            />
          )}
          {lines.map((line) => (
            <Line
              key={line.dataKey}
              type="monotone"
              dataKey={line.dataKey}
              name={line.name}
              stroke={line.color}
              strokeWidth={line.strokeWidth || 2.5}
              dot={false}
              activeDot={{
                r: 6,
                fill: line.color,
                stroke: "var(--bg-card)",
                strokeWidth: 2,
              }}
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}
