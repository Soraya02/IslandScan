import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Zap, CheckCircle2, Calendar, Mail, Shield } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import moment from "moment";

const features = [
  { icon: Calendar, text: "Automated weekly link scans — no action needed" },
  { icon: Mail, text: "Full scan report emailed to you every week" },
  { icon: Shield, text: "Detailed threat explanations & metadata signals" },
  { icon: CheckCircle2, text: "Priority in-app notifications for threats" },
];

export default function SubscriptionModal({ open, onClose, user, onSubscribed }) {
  const [purchasing, setPurchasing] = useState(false);
  const { toast } = useToast();

  const handlePurchase = async () => {
    setPurchasing(true);
    try {
      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setFullYear(endDate.getFullYear() + 1);

      const nextWeeklyScan = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);

      const sub = await base44.entities.Subscription.create({
        user_id: user.id,
        status: "active",
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        amount_paid: 50.00,
        next_weekly_scan: nextWeeklyScan.toISOString(),
      });

      // Send confirmation email
      await base44.integrations.Core.SendEmail({
        to: user.email,
        from_name: "LinkGuard Security",
        subject: "✅ LinkGuard Pro Subscription Confirmed",
        body: `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; border-radius: 12px; overflow: hidden;">
  <div style="background: #14532d; padding: 28px 32px; text-align: center;">
    <h1 style="color: #fff; margin: 0; font-size: 24px;">🔒 LinkGuard Pro</h1>
    <p style="color: #86efac; margin: 6px 0 0; font-size: 13px;">Your subscription is active!</p>
  </div>
  <div style="background: #fff; padding: 28px 32px;">
    <p style="color: #374151; font-size: 14px; line-height: 1.7;">Hi ${user.full_name || "there"},</p>
    <p style="color: #374151; font-size: 14px; line-height: 1.7;">Your <strong>LinkGuard Pro annual subscription</strong> is now active. Here's what you get:</p>
    <ul style="color: #374151; font-size: 13px; line-height: 2; padding-left: 18px;">
      <li>Automated weekly email link scans</li>
      <li>Full scan reports delivered to your inbox every week</li>
      <li>Detailed threat explanations and metadata analysis</li>
      <li>Instant notifications for malicious or suspicious links</li>
    </ul>
    <table style="width:100%; margin-top: 20px; border: 1px solid #e5e7eb; border-radius: 8px; border-collapse: collapse; overflow: hidden;">
      <tr style="background: #f9fafb;">
        <td style="padding: 10px 14px; color: #6b7280; font-size: 12px;">Subscription Start</td>
        <td style="padding: 10px 14px; color: #111827; font-size: 13px; font-weight: 600;">${moment(startDate).format("MMMM D, YYYY")}</td>
      </tr>
      <tr>
        <td style="padding: 10px 14px; color: #6b7280; font-size: 12px;">Subscription End</td>
        <td style="padding: 10px 14px; color: #111827; font-size: 13px; font-weight: 600;">${moment(endDate).format("MMMM D, YYYY")}</td>
      </tr>
      <tr style="background: #f9fafb;">
        <td style="padding: 10px 14px; color: #6b7280; font-size: 12px;">First Weekly Scan</td>
        <td style="padding: 10px 14px; color: #111827; font-size: 13px; font-weight: 600;">${moment(nextWeeklyScan).format("MMMM D, YYYY")}</td>
      </tr>
      <tr>
        <td style="padding: 10px 14px; color: #6b7280; font-size: 12px;">Amount Paid</td>
        <td style="padding: 10px 14px; color: #16a34a; font-size: 14px; font-weight: 700;">$50.00 USD</td>
      </tr>
    </table>
  </div>
  <div style="background: #f3f4f6; padding: 20px 32px; text-align: center;">
    <p style="color: #9ca3af; font-size: 11px; margin: 0;">LinkGuard — Email Link Protection</p>
  </div>
</div>
        `.trim(),
      });

      toast({ title: "🎉 Pro Subscription Activated!", description: "Weekly scans are now scheduled. Check your email for confirmation." });
      onSubscribed(sub);
      onClose();
    } catch (e) {
      toast({ title: "Purchase Failed", description: "Could not complete the purchase. Please try again.", variant: "destructive" });
    } finally {
      setPurchasing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="rounded-3xl max-w-sm mx-auto">
        <DialogHeader>
          <div className="flex items-center justify-center mb-2">
            <div className="w-14 h-14 bg-secondary/15 rounded-full flex items-center justify-center">
              <Zap className="w-7 h-7 text-secondary" />
            </div>
          </div>
          <DialogTitle className="text-center font-heading text-xl">LinkGuard Pro</DialogTitle>
          <p className="text-center text-muted-foreground text-sm">Annual subscription — $50.00/year</p>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {features.map(({ icon: Icon, text }, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-7 h-7 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                <Icon className="w-4 h-4 text-primary" />
              </div>
              <p className="text-sm text-foreground leading-relaxed">{text}</p>
            </div>
          ))}
        </div>

        <div className="bg-muted rounded-xl p-3 text-center">
          <p className="text-xs text-muted-foreground">
            Weekly scans are run automatically. Results are emailed to <strong>{user?.email}</strong> every week.
          </p>
        </div>

        <Button
          onClick={handlePurchase}
          disabled={purchasing}
          className="w-full rounded-xl font-heading font-semibold text-base py-5 bg-secondary text-secondary-foreground hover:bg-secondary/90"
        >
          {purchasing ? "Processing..." : "Subscribe for $50.00 / year"}
        </Button>

        <p className="text-center text-[11px] text-muted-foreground">
          Billed once annually. Cancel anytime from Settings.
        </p>
      </DialogContent>
    </Dialog>
  );
}