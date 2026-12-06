import React from 'react';

/**
 * Responsive SVG Radar Chart for Skill Compatibility Map (0-100 scale).
 * Uses project design system: Orange (#F97316) primary, Navy (#1E293B) text.
 */
const SkillRadarChart = ({ skills = [] }) => {
  if (!skills || skills.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-slate-500">
        No skills available to display on the compatibility map.
      </div>
    );
  }

  // Limit to 8 axes for readability on radar chart
  const chartSkills = skills.slice(0, 8);
  const count = chartSkills.length;
  const size = 340;
  const center = size / 2;
  const radius = 110;
  const levels = [25, 50, 75, 100];

  const getPoint = (index, value) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    };
  };

  const dataPoints = chartSkills.map((s, idx) => getPoint(idx, s.score ?? 0));
  const polygonPoints = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="w-full flex justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[360px] h-auto select-none"
        role="img"
        aria-label="Skill Compatibility Radar Chart"
      >
        {/* Concentric grid polygons */}
        {levels.map((lvl) => {
          const pts = chartSkills
            .map((_, idx) => {
              const p = getPoint(idx, lvl);
              return `${p.x},${p.y}`;
            })
            .join(' ');
          return (
            <polygon
              key={lvl}
              points={pts}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis lines */}
        {chartSkills.map((_, idx) => {
          const end = getPoint(idx, 100);
          return (
            <line
              key={idx}
              x1={center}
              y1={center}
              x2={end.x}
              y2={end.y}
              stroke="#CBD5E1"
              strokeWidth="1"
            />
          );
        })}

        {/* Data polygon */}
        <polygon
          points={polygonPoints}
          fill="rgba(249, 115, 22, 0.25)"
          stroke="#F97316"
          strokeWidth="2.5"
        />

        {/* Data points */}
        {dataPoints.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#F97316"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        ))}

        {/* Axis labels */}
        {chartSkills.map((s, idx) => {
          const labelPoint = getPoint(idx, 122);
          const score = s.score === null ? 'N/A' : `${s.score}%`;
          return (
            <text
              key={idx}
              x={labelPoint.x}
              y={labelPoint.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-[#1E293B] text-[10px] font-semibold"
            >
              <tspan x={labelPoint.x} dy="-0.3em">
                {s.name.length > 14 ? `${s.name.slice(0, 12)}…` : s.name}
              </tspan>
              <tspan x={labelPoint.x} dy="1.2em" className="fill-[#F97316] text-[9px] font-bold">
                {score}
              </tspan>
            </text>
          );
        })}
      </svg>
    </div>
  );
};

export default SkillRadarChart;
