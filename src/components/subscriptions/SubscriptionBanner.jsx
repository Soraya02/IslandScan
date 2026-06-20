import React from "react";
import { Zap, Calendar, CheckCircle2 } from "lucide-react";
import moment from "moment";

export default function SubscriptionBanner({ subscription, onUpgrade }) {
  if (subscription?.status === "active") {
    const daysLeft = moment(subscription.end_date).diff(moment(), "days");
    const nextScan = subscription.next_weekly_scan
      ? moment(subscription.next_weekly_scan).format("MMM D")
      : "Soon";

    return (
      <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 flex items-start gap-3">
        <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
          <CheckCircle2 className="w-4 h-4 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-heading font-semibold text-foreground">Pro Subscriber</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Weekly auto-scans active · {daysLeft} days left
          </p>
          <div className="flex items-center gap-1 mt-1">
            <Calendar className="w-3 h-3 text-primary" />
            <p className="text-[11px] text-primary font-medium">Next scan: {nextScan}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button onClick={onUpgrade} className="block w-full text-left">
      <div className="bg-secondary/10 border border-secondary/30 rounded-2xl p-4 flex items-start gap-3 hover:bg-secondary/15 transition-colors">
        <div className="w-8 h-8 bg-secondary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
          <Zap className="w-4 h-4 text-secondary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-heading font-semibold text-foreground">Go Pro — $50/year</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automated weekly scans + full email reports delivered to you every week
          </p>
        </div>
      </div>
    </button>
  );
}