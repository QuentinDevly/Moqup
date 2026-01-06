"use client";

import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from "recharts";

interface DataPoint {
  [key: string]: string | number;
}

interface BarConfig {
  dataKey: string;
  name: string;
  color: string;
  radius?: number;
}

interface BarChartProps {
  data: DataPoint[];
  bars: BarConfig[];
  xAxisKey: string;
  height?: number;
  showGrid?: boolean;
  showLegend?: boolean;
  horizontal?: boolean;
  formatXAxis?: (value: string) => string;
  formatTooltip?: (value: number) => string;
  colors?: string[];
}

export default function BarChart({
  data,
  bars,
  xAxisKey,
  height = 300,
  showGrid = true,
  showLegend = false,
  horizontal = false,
  formatXAxis,
  formatTooltip,
  colors,
}: BarChartProps) {
  const defaultColors = [
    "#ff6600",
    "#ff8533",
    "#ffa366",
    "#ffc299",
    "#ffe0cc",
  ];

  const defaultFormatTooltip = (value: number) => {
    return value.toLocaleString("fr-FR");
  };

  const Layout = horizontal ? (
    <ResponsiveContainer width="100%" height="100%">
      <RechartsBarChart
        data={data}
        layout="vertical"
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
      >
        {showGrid && (
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border)"
            horizontal={false}
          />
        )}
        <XAxis
          type="number"
          stroke="var(--text-muted)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          dataKey={xAxisKey}
          type="category"
          stroke="var(--text-muted)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={120}
          tickFormatter={formatXAxis}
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
          }}
          formatter={(value: number | undefined) => [
            (formatTooltip || defaultFormatTooltip)(value ?? 0),
            "",
          ]}
        />
        {showLegend && (
          <Legend
            formatter={(value) => (
              <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>
                {value}
              </span>
            )}
          />
        )}
        {bars.map((bar, index) => (
          <Bar
            key={bar.dataKey}
            dataKey={bar.dataKey}
            name={bar.name}
            fill={bar.color}
            radius={bar.radius || 4}
          >
            {colors &&
              data.map((_, dataIndex) => (
                <Cell
                  key={`cell-${dataIndex}`}
                  fill={colors[dataIndex % colors.length] || defaultColors[dataIndex % defaultColors.length]}
                />
              ))}
          </Bar>
        ))}
      </RechartsBarChart>
    </ResponsiveContainer>
  ) : (
    <ResponsiveContainer width="100%" height="100%">
      <RechartsBarChart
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
          stroke="var(--text-muted)"
          fontSize={12}
          tickLine={false}
          axisLine={{ stroke: "var(--border)" }}
          tickFormatter={formatXAxis}
          dy={10}
        />
        <YAxis
          stroke="var(--text-muted)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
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
          }}
          formatter={(value: number | undefined) => [
            (formatTooltip || defaultFormatTooltip)(value ?? 0),
            "",
          ]}
        />
        {showLegend && (
          <Legend
            formatter={(value) => (
              <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>
                {value}
              </span>
            )}
          />
        )}
        {bars.map((bar) => (
          <Bar
            key={bar.dataKey}
            dataKey={bar.dataKey}
            name={bar.name}
            fill={bar.color}
            radius={[bar.radius || 4, bar.radius || 4, 0, 0]}
          >
            {colors &&
              data.map((_, dataIndex) => (
                <Cell
                  key={`cell-${dataIndex}`}
                  fill={colors[dataIndex % colors.length] || defaultColors[dataIndex % defaultColors.length]}
                />
              ))}
          </Bar>
        ))}
      </RechartsBarChart>
    </ResponsiveContainer>
  );

  return (
    <div className="w-full" style={{ height }}>
      {Layout}
    </div>
  );
}
