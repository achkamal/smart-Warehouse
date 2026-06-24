"use client";

import React from "react";
import { LucideIcon } from "lucide-react";

interface SensorCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle: string;
  status: "normal" | "warning" | "danger";
  icon: LucideIcon;
  iconColor: string;
  trend?: string;
}

export const SensorCard: React.FC<SensorCardProps> = ({
  title,
  value,
  unit = "",
  subtitle,
  status,
  icon: Icon,
  iconColor,
  trend
}) => {
  // Get glow classes based on safety levels
  const getGlowClass = () => {
    switch (status) {
      case "danger":
        return "glow-red border-red-500/30 bg-red-500/5";
      case "warning":
        return "glow-amber border-amber-500/30 bg-amber-500/5";
      case "normal":
      default:
        return "glow-green border-emerald-500/20 bg-card";
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case "danger":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/20 text-red-650 dark:text-red-400 border border-red-500/30 animate-pulse">
            KRITIS
          </span>
        );
      case "warning":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            PERINGATAN
          </span>
        );
      case "normal":
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            NORMAL
          </span>
        );
    }
  };

  return (
    <div
      className={`relative overflow-hidden rounded-xl border p-6 transition-all duration-300 ${getGlowClass()} glass`}
    >
      {/* Decorative background grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--background),transparent)] opacity-40 pointer-events-none" />

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{title}</span>
        <div className={`p-2 rounded-lg bg-secondary text-${iconColor} border border-border`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-4 flex items-baseline gap-1">
        <span className="text-3xl font-bold tracking-tight text-foreground transition-all duration-300">
          {value}
        </span>
        {unit && (
          <span className="text-lg font-medium text-muted-foreground">{unit}</span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{subtitle}</span>
        {getStatusBadge()}
      </div>

      {trend && (
        <div className="mt-2 text-xs text-muted-foreground flex items-center gap-1 border-t border-border pt-2">
          <span>Sinyal IoT: {trend}</span>
        </div>
      )}
    </div>
  );
};
