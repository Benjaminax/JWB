import React from "react";
import { AreaChart as RechartsAreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart as RechartsBarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, LineChart as RechartsLineChart, Line } from "recharts";

const colors = {
  blue: "#3b82f6",
  cyan: "#06b6d4",
  sky: "#0ea5e9",
  indigo: "#6366f1",
  violet: "#8b5cf6",
  fuchsia: "#d946ef",
  slate: "#64748b",
  green: "#22c55e",
  emerald: "#10b981",
  rose: "#f43f5e"
};

// ----------------------------------------------------------------------
// Tremor-styled Card
// ----------------------------------------------------------------------
export function Card({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={`bg-white border border-[#eeeeee] shadow-sm rounded-xl p-6 ${className}`}>
      {children}
    </div>
  );
}

// ----------------------------------------------------------------------
// Custom Tooltip for Tremor charts
// ----------------------------------------------------------------------
const CustomTooltip = ({ active, payload, label, valueFormatter }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-[#eeeeee] shadow-md rounded-lg p-3 text-sm">
        <p className="font-semibold text-[#111111] mb-2">{label}</p>
        <div className="space-y-1">
          {payload.map((p: any, i: number) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="text-[#616161]">{p.name}</span>
              </div>
              <span className="font-medium text-[#111111]">
                {valueFormatter ? valueFormatter(p.value) : p.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

// ----------------------------------------------------------------------
// Area Chart
// ----------------------------------------------------------------------
export function AreaChart({ data, index, categories, colors: chartColors, valueFormatter, className = "" }: any) {
  return (
    <div className={`w-full h-80 ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsAreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            {categories.map((cat: string, i: number) => (
              <linearGradient key={cat} id={`color-${cat}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chartColors[i] || colors.blue} stopOpacity={0.3} />
                <stop offset="95%" stopColor={chartColors[i] || colors.blue} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eeeeee" />
          <XAxis 
            dataKey={index} 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#9e9e9e', fontSize: 12 }} 
            dy={10}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#9e9e9e', fontSize: 12 }}
            tickFormatter={valueFormatter}
            dx={-10}
          />
          <Tooltip content={<CustomTooltip valueFormatter={valueFormatter} />} />
          {categories.map((cat: string, i: number) => (
            <Area
              key={cat}
              type="monotone"
              dataKey={cat}
              stroke={chartColors[i] || colors.blue}
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#color-${cat})`}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          ))}
        </RechartsAreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ----------------------------------------------------------------------
// Bar Chart
// ----------------------------------------------------------------------
export function BarChart({ data, index, categories, colors: chartColors, valueFormatter, className = "" }: any) {
  return (
    <div className={`w-full h-80 ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eeeeee" />
          <XAxis 
            dataKey={index} 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#9e9e9e', fontSize: 12 }} 
            dy={10}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#9e9e9e', fontSize: 12 }}
            tickFormatter={valueFormatter}
            dx={-10}
          />
          <Tooltip content={<CustomTooltip valueFormatter={valueFormatter} />} cursor={{ fill: '#fafafa' }} />
          {categories.map((cat: string, i: number) => (
            <Bar
              key={cat}
              dataKey={cat}
              fill={chartColors[i] || colors.blue}
              radius={[4, 4, 0, 0]}
              barSize={32}
            />
          ))}
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ----------------------------------------------------------------------
// Donut Chart
// ----------------------------------------------------------------------
export function DonutChart({ data, category, index, colors: chartColors, valueFormatter, className = "" }: any) {
  return (
    <div className={`w-full h-80 relative ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <Tooltip content={<CustomTooltip valueFormatter={valueFormatter} />} />
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="60%"
            outerRadius="80%"
            paddingAngle={2}
            dataKey={category}
            nameKey={index}
            stroke="none"
          >
            {data.map((entry: any, i: number) => (
              <Cell key={`cell-${i}`} fill={chartColors[i % chartColors.length] || colors.blue} />
            ))}
          </Pie>
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
}

// ----------------------------------------------------------------------
// Line Chart
// ----------------------------------------------------------------------
export function LineChart({ data, index, categories, colors: chartColors, valueFormatter, className = "" }: any) {
  return (
    <div className={`w-full h-80 ${className}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eeeeee" />
          <XAxis 
            dataKey={index} 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#9e9e9e', fontSize: 12 }} 
            dy={10}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#9e9e9e', fontSize: 12 }}
            tickFormatter={valueFormatter}
            dx={-10}
          />
          <Tooltip content={<CustomTooltip valueFormatter={valueFormatter} />} />
          {categories.map((cat: string, i: number) => (
            <Line
              key={cat}
              type="monotone"
              dataKey={cat}
              stroke={chartColors[i] || colors.blue}
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 0, fill: chartColors[i] || colors.blue }}
              activeDot={{ r: 6, strokeWidth: 0 }}
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}
