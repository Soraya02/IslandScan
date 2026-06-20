import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import {
  Settings as SettingsIcon,
  Mail,
  Lock,
  LogOut,
  DollarSign,
  Shield,
  Clock,
  Zap,
  CheckCircle2,
  Calendar,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import SubscriptionModal from "@/components/subscription/SubscriptionModal";
import moment from "moment";

export default function Settings() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [newEmail, setNewEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const me = await base44.auth.me();
      setUser(me);

      const profiles = await base44.entities.UserProfile.filter({ user_id: me.id });
      if (profiles[0]) {
        setProfile(profiles[0]);
        setNewEmail(profiles[0].scan_email);
      }

      const subs = await base44.entities.Subscription.filter({ user_id: me.id, status: "active" });
      setSubscription(subs[0] || null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const canChangeEmail = () => {
    if (!profile?.email_set_date) return true;
    return moment().diff(moment(profile.email_set_date), "days") >= 30;
  };

  const daysUntilChange = () => {
    if (!profile?.email_set_date) return 0;
    return Math.max(0, 30 - moment().diff(moment(profile.email_set_date), "days"));
  };

  const handleEmailChange = async () => {
    if (!newEmail || newEmail === profile?.scan_email) return;
    if (!canChangeEmail()) {
      toast({
        title: "Email Change Locked",
        description: `You can change your scan email in ${daysUntilChange()} days.`,
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      const updated = await base44.entities.UserProfile.update(profile.id, {
        scan_email: newEmail,
        email_set_date: new Date().toISOString(),
      });
      setProfile(updated);
      toast({ title: "Email Updated", description: "Your scan email has been changed." });
    } catch (e) {
      toast({ title: "Error", description: "Could not update email.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscription) return;
    setCancelling(true);
    try {
      await base44.entities.Subscription.update(subscription.id, { status: "cancelled" });

      await base44.integrations.Core.SendEmail({
        to: user.email,
        from_name: "LinkGuard Security",
        subject: "LinkGuard Pro Subscription Cancelled",
        body: `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; border-radius: 12px; overflow: hidden;">
  <div style="background: #14532d; padding: 28px 32px; text-align: center;">
    <h1 style="color: #fff; margin: 0; font-size: 24px;">🔒 LinkGuard</h1>
  </div>
  <div style="background: #fff; padding: 28px 32px;">
    <p style="color: #374151; font-size: 14px; line-height: 1.7;">Hi ${user?.full_name || "there"},</p>
    <p style="color: #374151; font-size: 14px; line-height: 1.7;">Your <strong>LinkGuard Pro subscription</strong> has been cancelled. Your weekly automated scans will stop immediately.</p>
    <p style="color: #374151; font-size: 14px; line-height: 1.7;">You can still run manual scans for $0.25 each at any time. We hope to see you back on Pro soon!</p>
  </div>
  <div style="background: #f3f4f6; padding: 20px 32px; text-align: center;">
    <p style="color: #9ca3af; font-size: 11px; margin: 0;">LinkGuard — Email Link Protection</p>
  </div>
</div>
        `.trim(),
      });

      setSubscription(null);
      toast({ title: "Subscription Cancelled", description: "Weekly scans have been stopped." });
    } catch (e) {
      toast({ title: "Error", description: "Could not cancel subscription.", variant: "destructive" });
    } finally {
      setCancelling(false);
    }
  };

  const handleLogout = () => {
    base44.auth.logout("/login");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const emailLocked = !canChangeEmail();

  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
          <SettingsIcon className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-heading font-bold text-foreground">Settings</h1>
          <p className="text-xs text-muted-foreground">Manage your account</p>
        </div>
      </div>

      {/* Account Info */}
      <div className="bg-card rounded-2xl border border-border p-4 space-y-3">
        <h2 className="text-sm font-heading font-semibold text-foreground flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          Account
        </h2>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Name</p>
          <p className="text-sm font-medium text-foreground">{user?.full_name || "—"}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Account Email</p>
          <p className="text-sm font-medium text-foreground">{user?.email}</p>
        </div>
      </div>

      {/* Subscription Section */}
      {subscription?.status === "active" ? (
        <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-heading font-semibold text-foreground">Pro Subscription Active</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-background/60 rounded-xl p-3">
              <p className="text-[11px] text-muted-foreground">Started</p>
              <p className="text-xs font-semibold text-foreground mt-0.5">
                {moment(subscription.start_date).format("MMM D, YYYY")}
              </p>
            </div>
            <div className="bg-background/60 rounded-xl p-3">
              <p className="text-[11px] text-muted-foreground">Expires</p>
              <p className="text-xs font-semibold text-foreground mt-0.5">
                {moment(subscription.end_date).format("MMM D, YYYY")}
              </p>
            </div>
          </div>
          {subscription.next_weekly_scan && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="w-3.5 h-3.5 text-primary" />
              <span>
                Next weekly scan:{" "}
                <strong className="text-foreground">
                  {moment(subscription.next_weekly_scan).format("MMM D, YYYY")}
                </strong>
              </span>
            </div>
          )}
          <Button
            onClick={handleCancelSubscription}
            disabled={cancelling}
            variant="outline"
            size="sm"
            className="w-full rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 text-xs"
          >
            <XCircle className="w-3.5 h-3.5 mr-1.5" />
            {cancelling ? "Cancelling..." : "Cancel Subscription"}
          </Button>
        </div>
      ) : (
        <div className="bg-secondary/10 border border-secondary/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-secondary" />
            <h2 className="text-sm font-heading font-semibold text-foreground">LinkGuard Pro</h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Get automated weekly scans with full email reports delivered to your inbox — $50.00/year.
          </p>
          <Button
            onClick={() => setShowSubModal(true)}
            className="w-full rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/90 font-heading font-semibold"
          >
            Subscribe — $50.00 / year
          </Button>
        </div>
      )}

      {/* Scan Email */}
      <div className="bg-card rounded-2xl border border-border p-4 space-y-4">
        <h2 className="text-sm font-heading font-semibold text-foreground flex items-center gap-2">
          <Mail className="w-4 h-4 text-primary" />
          Scan Email
        </h2>

        {emailLocked && (
          <div className="bg-secondary/10 rounded-xl p-3 flex items-start gap-2">
            <Lock className="w-4 h-4 text-secondary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-medium text-foreground">Email change locked</p>
              <p className="text-xs text-muted-foreground">
                Available in {daysUntilChange()} days
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Input
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            disabled={emailLocked}
            placeholder="Enter scan email"
            className="rounded-xl"
          />
          <Button
            onClick={handleEmailChange}
            disabled={emailLocked || saving || newEmail === profile?.scan_email}
            className="w-full rounded-xl"
          >
            {saving ? "Updating..." : "Update Scan Email"}
          </Button>
        </div>

        {profile?.email_set_date && (
          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Last changed {moment(profile.email_set_date).fromNow()}
          </p>
        )}
      </div>

      {/* Billing Summary */}
      <div className="bg-card rounded-2xl border border-border p-4 space-y-3">
        <h2 className="text-sm font-heading font-semibold text-foreground flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-secondary" />
          Billing Summary
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-muted rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Total Scans</p>
            <p className="text-lg font-heading font-bold">{profile?.total_scans || 0}</p>
          </div>
          <div className="bg-muted rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Manual Spend</p>
            <p className="text-lg font-heading font-bold">${(profile?.total_spent || 0).toFixed(2)}</p>
          </div>
        </div>
        {subscription?.status === "active" && (
          <div className="bg-muted rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Pro Subscription</p>
            <p className="text-sm font-heading font-bold text-primary">
              $50.00 / year · Active
            </p>
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">Manual scans: $0.25 each · Pro weekly scans: included</p>
      </div>

      {/* Logout */}
      <Button
        onClick={handleLogout}
        variant="outline"
        className="w-full rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
      >
        <LogOut className="w-4 h-4 mr-2" />
        Log Out
      </Button>

      <SubscriptionModal
        open={showSubModal}
        onClose={() => setShowSubModal(false)}
        user={user}
        onSubscribed={(sub) => setSubscription(sub)}
      />
    </div>
  );
}