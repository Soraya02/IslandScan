import React from "react";
import { ShieldAlert, ShieldCheck, ShieldQuestion, Check } from "lucide-react";
import moment from "moment";
import { useNavigate } from "react-router-dom";

const rankingConfig = {
  malicious: { icon: ShieldAlert, color: "text-destructive", bg: "bg-destructive/10" },
  suspicious: { icon: ShieldAlert, color: "text-yellow-600", bg: "bg-yellow-50" },
  clean: { icon: ShieldCheck, color: "text-primary", bg: "bg-primary/10" },
  unknown: { icon: ShieldQuestion, color: "text-muted-foreground", bg: "bg-muted" },
};

export default function NotificationCard({ notification, onMarkRead }) {
  const config = rankingConfig[notification.ranking] || rankingConfig.unknown;
  const Icon = config.icon;
  const navigate = useNavigate();

  const handleCardClick = () => {
    if (!notification.read) onMarkRead(notification.id);
    navigate("/scans");
  };

  return (
    <div
      onClick={handleCardClick}
      className={`rounded-2xl p-4 space-y-1.5 border transition-all cursor-pointer hover:opacity-90 ${
        notification.read
          ? "bg-card border-border opacity-60"
          : `${config.bg} border-transparent`
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className={`w-5 h-5 flex-shrink-0 ${config.color}`} />
          <p className="text-sm font-heading font-semibold text-foreground truncate">
            {notification.title}
          </p>
        </div>
        {!notification.read && (
          <button
            onClick={(e) => { e.stopPropagation(); onMarkRead(notification.id); }}
            className="flex-shrink-0 p-1 rounded-lg hover:bg-foreground/5 transition-colors"
            title="Mark as read"
          >
            <Check className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed pl-7">
        {notification.message}
      </p>
      <p className="text-[11px] text-muted-foreground pl-7">
        {moment(notification.created_date).fromNow()}
      </p>
    </div>
  );
}