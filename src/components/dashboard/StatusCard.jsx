import React from "react";
import { Shield, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";

const rankingConfig = {
  malicious: { icon: ShieldAlert, color: "text-destructive", bg: "bg-destructive/10", label: "Malicious" },
  suspicious: { icon: ShieldAlert, color: "text-secondary", bg: "bg-secondary/10", label: "Suspicious" },
  clean: { icon: ShieldCheck, color: "text-primary", bg: "bg-primary/10", label: "Clean" },
  unknown: { icon: ShieldQuestion, color: "text-muted-foreground", bg: "bg-muted", label: "Unknown" },
};

export default function StatusCard({ ranking, count }) {
  const config = rankingConfig[ranking] || rankingConfig.unknown;
  const Icon = config.icon;

  return (
    <div className={`${config.bg} rounded-2xl p-4 flex items-center gap-3`}>
      <div className={`${config.color}`}>
        <Icon className="w-7 h-7" />
      </div>
      <div>
        <p className="text-2xl font-heading font-bold text-foreground">{count}</p>
        <p className="text-xs text-muted-foreground font-medium">{config.label}</p>
      </div>
    </div>
  );
}