import React, { useMemo } from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

export interface RadarDomainData {
  name: string;
  shortName: string;
  score: number;
  max: number;
  fullMark: number;
}

interface ComplianceRadarProps {
  domains: Array<{ name: string; score: number; max: number }>;
  isDark: boolean;
  className?: string;
}

function shortenDomainName(name: string): string {
  const map: Record<string, string> = {
    'D1: Interoperability & FHIR': 'FHIR',
    'D2: WHO SMART Guidelines': 'WHO SMART',
    'D3: Shared Services': 'Shared Svc',
    'D4: Security & Privacy': 'Security',
    'D5: Africa Operational Readiness': 'Africa Ready',
  };
  return map[name] || name.replace(/^D\d+:\s*/, '').substring(0, 12);
}

function CustomTooltip({ active, payload, isDark }: any) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0]?.payload;
  if (!data) return null;

  const pct = Math.round((data.score / data.max) * 100);
  const statusColor = pct >= 80 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div
      className="rounded-xl shadow-2xl px-4 py-3 border backdrop-blur-md transition-all duration-200"
      style={{
        background: isDark ? 'rgba(18, 18, 18, 0.9)' : 'rgba(255, 255, 255, 0.95)',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
        color: isDark ? '#f3f4f6' : '#111827',
      }}
    >
      <p className="text-sm font-bold mb-1" style={{ fontFamily: 'var(--font-display)' }}>
        {data.name}
      </p>
      <div className="flex items-baseline gap-2">
        <span className="text-lg font-extrabold" style={{ fontFamily: 'var(--font-display)' }}>
          {data.score}/{data.max}
        </span>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-white" style={{ background: statusColor }}>
          {pct}%
        </span>
      </div>
      <div className="mt-2 w-full h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? '#222222' : '#e5e7eb' }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: statusColor,
            boxShadow: `0 0 8px ${statusColor}`,
          }}
        />
      </div>
    </div>
  );
}

export function ComplianceRadar({ domains, isDark, className = '' }: ComplianceRadarProps) {
  const data = useMemo(() => {
    return domains.map((d) => ({
      name: d.name,
      shortName: shortenDomainName(d.name),
      score: d.score,
      max: d.max,
      fullMark: d.max,
      pct: Math.round((d.score / d.max) * 100),
    }));
  }, [domains]);

  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const axisColor = isDark ? '#9ca3af' : '#4b5563';
  const strokeColor = isDark ? '#10b981' : '#059669';
  const fillColor = isDark ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.15)';

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3
          className="text-lg font-bold tracking-tight"
          style={{
            fontFamily: 'var(--font-display)',
            color: isDark ? '#ffffff' : '#111827',
          }}
        >
          Compliance Overview Radar
        </h3>
        <div className="flex items-center gap-3">
          {data.map((d, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div
                className="w-2 h-2 rounded-full"
                style={{
                  background: d.pct >= 80 ? '#10b981' : d.pct >= 50 ? '#f59e0b' : '#ef4444',
                  boxShadow: `0 0 6px ${d.pct >= 80 ? '#10b981' : d.pct >= 50 ? '#f59e0b' : '#ef4444'}`,
                }}
              />
              <span className="text-[11px] font-medium" style={{ color: isDark ? '#9ca3af' : '#6b7280' }}>
                {d.shortName}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-2xl p-4 transition-all duration-300"
        style={{
          background: isDark ? 'rgba(12, 12, 12, 0.7)' : 'rgba(250, 250, 250, 0.8)',
          backdropFilter: 'blur(12px)',
          border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
        }}
      >
        <ResponsiveContainer width="100%" height={330}>
          <RadarChart data={data} cx="50%" cy="50%" outerRadius="75%">
            <PolarGrid stroke={gridColor} strokeDasharray="3 3" />
            <PolarAngleAxis
              dataKey="shortName"
              tick={{
                fill: axisColor,
                fontSize: 11,
                fontWeight: 600,
                fontFamily: 'var(--font-primary, sans-serif)',
              }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 'dataMax']}
              tick={false}
              axisLine={false}
            />
            <Radar
              name="Compliance"
              dataKey="score"
              stroke={strokeColor}
              fill={fillColor}
              strokeWidth={2.5}
              fillOpacity={1}
              animationBegin={150}
              animationDuration={1400}
              animationEasing="ease-out"
              dot={{
                r: 5,
                fill: strokeColor,
                stroke: isDark ? '#0c0c0c' : '#ffffff',
                strokeWidth: 2,
              }}
              activeDot={{
                r: 7,
                fill: strokeColor,
                stroke: isDark ? '#ffffff' : '#000000',
                strokeWidth: 2,
              }}
            />
            <Tooltip content={<CustomTooltip isDark={isDark} />} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
