"use client";

import React, { useState, useEffect } from "react";
import { useWarehouse } from "../context/WarehouseContext";

// Types
interface Point {
  label: string;
  suhu: number;
  kelembapan: number;
}

export const SensorCharts: React.FC = () => {
  const { sensors } = useWarehouse();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [historyData, setHistoryData] = useState<Point[]>([]);
  const [distributions, setDistributions] = useState<{ category: string; weight: number }[]>([]);

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const res = await fetch('/api/sensors');
        if (res.ok) {
          const data = await res.json();
          setHistoryData(data.history || []);
          setDistributions(data.distribution || []);
        }
      } catch (err) {
        console.error("Gagal memuat data grafik:", err);
      }
    };
    fetchChartData();
  }, [sensors]);

  const mockData = historyData; // Alias to keep downstream code working

  // Width & height of chart canvas
  const width = 500;
  const height = 220;

  // Temperature line points path builder
  // Map temperatures to y-axis coordinates (20°C to 35°C mapping)
  const getTempY = (val: number) => {
    const minTemp = 20;
    const maxTemp = 35;
    const padding = 30;
    return height - padding - ((val - minTemp) / (maxTemp - minTemp)) * (height - 2 * padding);
  };

  // Humidity line points path builder
  // Map humidity to y-axis coordinates (40% to 80% mapping)
  const getHumY = (val: number) => {
    const minHum = 40;
    const maxHum = 80;
    const padding = 30;
    return height - padding - ((val - minHum) / (maxHum - minHum)) * (height - 2 * padding);
  };

  const tempPoints = mockData.map((d, i) => ({
    x: 40 + (i * (width - 80)) / (mockData.length - 1 || 1),
    y: getTempY(d.suhu),
    val: d.suhu,
    label: d.label
  }));

  const humPoints = mockData.map((d, i) => ({
    x: 40 + (i * (width - 80)) / (mockData.length - 1 || 1),
    y: getHumY(d.kelembapan),
    val: d.kelembapan,
    label: d.label
  }));

  // Build SVG Path string
  const getLinePath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    return pts.reduce((path, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${path} L ${p.x} ${p.y}`), "");
  };

  // Build Area SVG Path string
  const getAreaPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    const start = pts[0];
    const end = pts[pts.length - 1];
    let path = `M ${start.x} ${height - 30}`;
    pts.forEach(p => {
      path += ` L ${p.x} ${p.y}`;
    });
    path += ` L ${end.x} ${height - 30} Z`;
    return path;
  };

  const tempLine = getLinePath(tempPoints);
  const tempArea = getAreaPath(tempPoints);
  const humLine = getLinePath(humPoints);
  const humArea = getAreaPath(humPoints);

  const getColorByCategory = (catName: string) => {
    const lower = catName.toLowerCase();
    if (lower.includes("logam") || lower.includes("konstruksi") || lower.includes("besi") || lower.includes("baja")) return "from-blue-500 to-indigo-650";
    if (lower.includes("semen") || lower.includes("bangunan") || lower.includes("semen padang")) return "from-emerald-500 to-teal-600";
    if (lower.includes("kabel") || lower.includes("listrik") || lower.includes("kelistrikan")) return "from-amber-500 to-orange-600";
    return "from-fuchsia-500 to-pink-600";
  };

  // Stock categories bar chart data
  const stockCategories = distributions.map(d => ({
    category: d.category,
    weight: d.weight,
    color: getColorByCategory(d.category)
  }));

  const maxWeight = stockCategories.length > 0 ? Math.max(...stockCategories.map(c => c.weight), 1) : 1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Environmental Trends Line Chart */}
      <div className="glass border border-border rounded-xl p-6 relative">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Tren Lingkungan (6 Jam Terakhir)</h3>
            <p className="text-xs text-muted-foreground">Monitoring real-time Suhu & Kelembapan</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
              <span className="text-muted-foreground">Suhu (°C)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-400 inline-block" />
              <span className="text-muted-foreground">Kelembapan (%)</span>
            </div>
          </div>
        </div>

        <div className="w-full relative h-[220px]">
          <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            {[0, 1, 2, 3, 4].map(i => {
              const y = 30 + (i * (height - 60)) / 4;
              return (
                <line
                  key={i}
                  x1="40"
                  y1={y}
                  x2={width - 40}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              );
            })}

            {/* Temperature Area and Line */}
            <path d={tempArea} fill="url(#tempGrad)" />
            <path d={tempLine} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

            {/* Humidity Area and Line */}
            <path d={humArea} fill="url(#humGrad)" />
            <path d={humLine} fill="none" stroke="#2dd4bf" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

            {/* Interactions hover vertical line */}
            {hoveredIndex !== null && (
              <line
                x1={tempPoints[hoveredIndex].x}
                y1="30"
                x2={tempPoints[hoveredIndex].x}
                y2={height - 30}
                stroke="var(--muted-foreground)"
                strokeWidth="1.5"
                strokeDasharray="2 2"
              />
            )}

            {/* Data Dots & Hover trigger targets */}
            {tempPoints.map((pt, i) => (
              <g key={i}>
                {/* Temp Dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredIndex === i ? 5 : 3.5}
                  fill="var(--card)"
                  stroke="#3b82f6"
                  strokeWidth="2"
                  className="transition-all duration-200"
                />
                {/* Humidity Dot */}
                <circle
                  cx={humPoints[i].x}
                  cy={humPoints[i].y}
                  r={hoveredIndex === i ? 5 : 3}
                  fill="var(--card)"
                  stroke="#2dd4bf"
                  strokeWidth="2"
                  className="transition-all duration-200"
                />
                {/* X-Axis labels */}
                <text
                  x={pt.x}
                  y={height - 10}
                  fill="var(--muted-foreground)"
                  fontSize="10"
                  textAnchor="middle"
                  className="font-mono"
                >
                  {pt.label}
                </text>
                {/* Invisible hover overlay bounds */}
                <rect
                  x={pt.x - 20}
                  y="10"
                  width="40"
                  height={height - 20}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              </g>
            ))}
          </svg>

          {/* Interactive Tooltip Card overlay */}
          {hoveredIndex !== null && (
            <div
              className="absolute pointer-events-none bg-card border border-border rounded-lg p-2.5 text-xs shadow-xl transition-all duration-100 text-foreground"
              style={{
                left: `${(tempPoints[hoveredIndex].x / width) * 100}%`,
                top: `${(tempPoints[hoveredIndex].y / height) * 100 - 65}%`,
                transform: "translateX(-50%)",
              }}
            >
              <div className="font-semibold text-foreground border-b border-border pb-1 mb-1 font-mono">
                Pukul {mockData[hoveredIndex].label}
              </div>
              <div className="flex gap-4">
                <span className="text-blue-500 dark:text-blue-400">
                  Suhu: <strong>{mockData[hoveredIndex].suhu}°C</strong>
                </span>
                <span className="text-teal-650 dark:text-teal-400">
                  Kelembapan: <strong>{mockData[hoveredIndex].kelembapan}%</strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stock Category weight bar graph */}
      <div className="glass border border-border rounded-xl p-6">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Distribusi Berat Stok Barang</h3>
          <p className="text-xs text-muted-foreground">Kalkulasi total kapasitas per kategori barang (Kg)</p>
        </div>

        <div className="mt-6 space-y-4">
          {stockCategories.map((cat, i) => {
            const percentage = (cat.weight / maxWeight) * 100;
            return (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-muted-foreground">{cat.category}</span>
                  <span className="text-foreground font-mono">
                    {cat.weight.toLocaleString("id-ID")} Kg
                  </span>
                </div>
                <div className="w-full bg-secondary rounded-full h-3.5 overflow-hidden border border-border">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${cat.color} transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
