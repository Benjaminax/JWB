/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import {
  Area,
  Bar,
  Line,
  AreaChart as RechartsAreaChart,
  BarChart as RechartsBarChart,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

export interface SparkAreaChartProps extends React.HTMLAttributes<HTMLDivElement> {
  data: Record<string, any>[];
  categories: string[];
  index: string;
  colors?: string[];
  autoMinValue?: boolean;
  minValue?: number;
  maxValue?: number;
  connectNulls?: boolean;
  type?: "default" | "stacked" | "percent";
  fill?: "gradient" | "solid" | "none";
}

export const SparkAreaChart = React.forwardRef<HTMLDivElement, SparkAreaChartProps>(
  (props, forwardedRef) => {
    const {
      data = [],
      categories = [],
      index,
      colors = ["#3b82f6", "#10b981", "#f59e0b"],
      autoMinValue = false,
      minValue,
      maxValue,
      connectNulls = false,
      type = "default",
      className = "h-12 w-48",
      fill = "gradient",
      style,
      ...other
    } = props;

    const areaId = React.useId();

    const yAxisDomain = [
      minValue ?? (autoMinValue ? "auto" : 0),
      maxValue ?? "auto"
    ];

    return (
      <div ref={forwardedRef} className={`relative flex-shrink-0 ${className}`} style={{ minWidth: 160, minHeight: 48, ...style }} {...other}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsAreaChart
            data={data}
            margin={{ bottom: 1, left: 1, right: 1, top: 1 }}
            stackOffset={type === "percent" ? "expand" : undefined}
          >
            <XAxis hide dataKey={index} />
            <YAxis hide domain={yAxisDomain as any} />
            {categories.map((category, i) => {
              const color = colors[i % colors.length] || "#10b981";
              const categoryId = `${areaId}-${category.replace(/[^a-zA-Z0-9]/g, "")}`;
              return (
                <React.Fragment key={category}>
                  <defs>
                    <linearGradient id={categoryId} x1="0" y1="0" x2="0" y2="1">
                      {fill === "gradient" ? (
                        <>
                          <stop offset="5%" stopColor={color} stopOpacity={0.45} />
                          <stop offset="95%" stopColor={color} stopOpacity={0.0} />
                        </>
                      ) : fill === "solid" ? (
                        <stop stopColor={color} stopOpacity={0.3} />
                      ) : (
                        <stop stopColor={color} stopOpacity={0} />
                      )}
                    </linearGradient>
                  </defs>
                  <Area
                    dot={false}
                    strokeOpacity={1}
                    name={category}
                    type="linear"
                    dataKey={category}
                    stroke={color}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    isAnimationActive={true}
                    connectNulls={connectNulls}
                    stackId={type === "stacked" || type === "percent" ? "stack" : undefined}
                    fill={`url(#${categoryId})`}
                  />
                </React.Fragment>
              );
            })}
          </RechartsAreaChart>
        </ResponsiveContainer>
      </div>
    );
  }
);
SparkAreaChart.displayName = "SparkAreaChart";

export interface SparkLineChartProps extends React.HTMLAttributes<HTMLDivElement> {
  data: Record<string, any>[];
  categories: string[];
  index: string;
  colors?: string[];
  autoMinValue?: boolean;
  minValue?: number;
  maxValue?: number;
  connectNulls?: boolean;
}

export const SparkLineChart = React.forwardRef<HTMLDivElement, SparkLineChartProps>(
  (props, forwardedRef) => {
    const {
      data = [],
      categories = [],
      index,
      colors = ["#10b981", "#3b82f6"],
      autoMinValue = false,
      minValue,
      maxValue,
      connectNulls = false,
      className = "h-10 w-28",
      ...other
    } = props;

    const yAxisDomain = [
      minValue ?? (autoMinValue ? "auto" : 0),
      maxValue ?? "auto"
    ];

    return (
      <div ref={forwardedRef} className={`h-10 w-28 ${className}`} {...other}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsLineChart
            data={data}
            margin={{ bottom: 1, left: 1, right: 1, top: 1 }}
          >
            <XAxis hide dataKey={index} />
            <YAxis hide domain={yAxisDomain as any} />
            {categories.map((category, i) => {
              const color = colors[i % colors.length] || "#10b981";
              return (
                <Line
                  key={category}
                  dot={false}
                  strokeOpacity={1}
                  name={category}
                  type="monotone"
                  dataKey={category}
                  stroke={color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  isAnimationActive={true}
                  connectNulls={connectNulls}
                />
              );
            })}
          </RechartsLineChart>
        </ResponsiveContainer>
      </div>
    );
  }
);
SparkLineChart.displayName = "SparkLineChart";

export interface SparkBarChartProps extends React.HTMLAttributes<HTMLDivElement> {
  data: Record<string, any>[];
  index: string;
  categories: string[];
  colors?: string[];
  autoMinValue?: boolean;
  minValue?: number;
  maxValue?: number;
  barCategoryGap?: string | number;
  type?: "default" | "stacked" | "percent";
}

export const SparkBarChart = React.forwardRef<HTMLDivElement, SparkBarChartProps>(
  (props, forwardedRef) => {
    const {
      data = [],
      categories = [],
      index,
      colors = ["#10b981", "#3b82f6"],
      autoMinValue = false,
      minValue,
      maxValue,
      barCategoryGap,
      type = "default",
      className = "h-10 w-28",
      ...other
    } = props;

    const yAxisDomain = [
      minValue ?? (autoMinValue ? "auto" : 0),
      maxValue ?? "auto"
    ];

    return (
      <div ref={forwardedRef} className={`h-10 w-28 ${className}`} {...other}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsBarChart
            data={data}
            margin={{ bottom: 1, left: 1, right: 1, top: 1 }}
            stackOffset={type === "percent" ? "expand" : undefined}
            barCategoryGap={barCategoryGap}
          >
            <XAxis hide dataKey={index} />
            <YAxis hide domain={yAxisDomain as any} />
            {categories.map((category, i) => {
              const color = colors[i % colors.length] || "#10b981";
              return (
                <Bar
                  key={category}
                  name={category}
                  type="monotone"
                  dataKey={category}
                  stackId={type === "stacked" || type === "percent" ? "stack" : undefined}
                  isAnimationActive={true}
                  fill={color}
                  radius={[2, 2, 0, 0]}
                />
              );
            })}
          </RechartsBarChart>
        </ResponsiveContainer>
      </div>
    );
  }
);
SparkBarChart.displayName = "SparkBarChart";
