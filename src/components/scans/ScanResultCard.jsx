import React, { useState } from "react";
import { ShieldAlert, ShieldCheck, ShieldQuestion, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import moment from "moment";

const rankingConfig = {
  malicious: {
    icon: ShieldAlert,
    color: "text-destructive",
    bg: "bg-destructive/10",
    border: "border-destructive/20",
    label: "Malicious",
  },
  suspicious: {
    icon: ShieldAlert,
    color: "text-yellow-600",
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    label: "Suspicious",
  },
  clean: {
    icon: ShieldCheck,
    color: "text-primary",
    bg: "bg-primary/10",
    border: "border-primary/20",
    label: "Clean",
  },
  unknown: {
    icon: ShieldQuestion,
    color: "text-muted-foreground",
    bg: "bg-muted",
    border: "border-border",
    label: "Unknown",
  },
};

export default function ScanResultCard({ result }) {
  const [expanded, setExpanded] = useState(false);
  const config = rankingConfig[result.ranking] || rankingConfig.unknown;
  const Icon = config.icon;

  // Split details into explanation + bullet points
  const rawDetails = result.details || "";
  const parts = rawDetails.split("\n\n");
  const explanation = parts[0] || "";
  const bulletLines = parts.slice(1).join("\n").split("\n").filter((l) => l.trim().startsWith("•"));

  const scanTypeLabel =
    result.scan_type === "weekly_automated" ? "Weekly Auto" : "Manual Scan";

  return (
    <div className={`${config.bg} border ${config.border} rounded-2xl p-4 space-y-2`}>
      {/* Top row */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Icon className={`w-5 h-5 ${config.color}`} />
          <span className={`text-sm font-heading font-bold capitalize ${config.color}`}>
            {config.label}
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {moment(result.created_date).fromNow()}
        </span>
      </div>

      {/* Email subject */}
      {result.email_subject && (
        <p className="text-sm font-semibold text-foreground">{result.email_subject}</p>
      )}

      {/* URL */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ExternalLink className="w-3 h-3 flex-shrink-0" />
        <span className="truncate">{result.link_url}</span>
      </div>

      {/* Explanation — always shown */}
      {explanation && (
        <p className="text-xs text-foreground/80 leading-relaxed">{explanation}</p>
      )}

      {/* Expand / collapse metadata signals */}
      {bulletLines.length > 0 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-xs font-medium text-primary mt-1"
        >
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {expanded ? "Hide" : "Show"} metadata signals ({bulletLines.length})
        </button>
      )}

      {expanded && bulletLines.length > 0 && (
        <ul className="space-y-1 pt-1">
          {bulletLines.map((line, i) => (
            <li key={i} className="text-xs text-muted-foreground leading-relaxed">
              {line}
            </li>
          ))}
        </ul>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-current/10">
        <span className="text-[11px] text-muted-foreground">{scanTypeLabel}</span>
        {result.scan_type !== "weekly_automated" && (
          <span className="text-[11px] font-medium text-foreground">
            ${result.cost?.toFixed(2) || "0.25"}
          </span>
        )}
        {result.scan_type === "weekly_automated" && (
          <span className="text-[11px] font-medium text-primary">Included in Pro</span>
        )}
      </div>
    </div>
  );
}