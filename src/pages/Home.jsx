import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Shield, Mail, DollarSign, Activity, Lock, Check, Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import moment from "moment";
import StatusCard from "@/components/dashboard/StatusCard";
import ScanButton from "@/components/dashboard/ScanButton";
import ScanResultCard from "@/components/scans/ScanResultCard";
import SubscriptionBanner from "@/components/subscription/SubscriptionBanner";
import SubscriptionModal from "@/components/subscription/SubscriptionModal";
import { useToast } from "@/components/ui/use-toast";
import { runMetadataScan, checkAndRunWeeklyScan } from "@/lib/scanUtils";

export default function Home() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showSubModal, setShowSubModal] = useState(false);
  const [scanEmail, setScanEmail] = useState("");
  const [editingEmail, setEditingEmail] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [rankingCounts, setRankingCounts] = useState({
    malicious: 0,
    suspicious: 0,
    clean: 0,
    unknown: 0,
  });
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const me = await base44.auth.me();
      setUser(me);

      // Load or create profile
      const profiles = await base44.entities.UserProfile.filter({ user_id: me.id });
      let userProfile = profiles[0];
      if (!userProfile) {
        userProfile = await base44.entities.UserProfile.create({
          user_id: me.id,
          scan_email: me.email,
          email_set_date: new Date().toISOString(),
          total_scans: 0,
          total_spent: 0,
          threats_found: 0,
        });
      }
      setProfile(userProfile);
      setScanEmail(userProfile.scan_email || me.email);

      // Load subscription
      const subs = await base44.entities.Subscription.filter({ user_id: me.id, status: "active" });
      const activeSub = subs[0] || null;
      setSubscription(activeSub);

      // Check & run weekly scan if due
      if (activeSub) {
        checkAndRunWeeklyScan({ user: me, profile: userProfile, subscription: activeSub }).then(
          (weeklyResult) => {
            if (weeklyResult) {
              toast({
                title: "📅 Weekly Scan Complete",
                description: "Your automated weekly scan just ran. Results sent to your email.",
              });
              loadScans(me.id);
            }
          }
        );
      }

      await loadScans(me.id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadScans = async (userId) => {
    const uid = userId || user?.id;
    if (!uid) return;

    const recentResults = await base44.entities.ScanResult.filter(
      { user_id: uid },
      "-created_date",
      5
    );
    setRecentScans(recentResults);

    const allScans = await base44.entities.ScanResult.filter({ user_id: uid });
    const counts = { malicious: 0, suspicious: 0, clean: 0, unknown: 0 };
    allScans.forEach((s) => {
      if (counts[s.ranking] !== undefined) counts[s.ranking]++;
    });
    setRankingCounts(counts);
  };

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const canChangeEmail = () => {
    if (!profile?.email_set_date) return true;
    return moment().diff(moment(profile.email_set_date), "days") >= 30;
  };

  const daysUntilChange = () =>
    Math.max(0, 30 - moment().diff(moment(profile?.email_set_date), "days"));

  const handleSaveEmail = async () => {
    if (!isValidEmail(scanEmail)) {
      toast({ title: "Invalid Email", description: "Please enter a valid email address.", variant: "destructive" });
      return;
    }
    if (scanEmail === profile.scan_email) { setEditingEmail(false); return; }
    if (!canChangeEmail()) {
      toast({ title: "Email Locked", description: `You can change the scan email in ${daysUntilChange()} days.`, variant: "destructive" });
      return;
    }
    setSavingEmail(true);
    try {
      const updated = await base44.entities.UserProfile.update(profile.id, {
        scan_email: scanEmail,
        email_set_date: new Date().toISOString(),
      });
      setProfile(updated);
      setEditingEmail(false);
      toast({ title: "Scan Email Updated", description: `Now scanning: ${scanEmail}` });
    } catch (e) {
      toast({ title: "Error", description: "Could not save email.", variant: "destructive" });
    } finally {
      setSavingEmail(false);
    }
  };

  const handleScan = async () => {
    if (!profile || !user) return;
    if (!isValidEmail(profile.scan_email)) {
      toast({ title: "Invalid Scan Email", description: "Please set a valid email address before scanning.", variant: "destructive" });
      return;
    }
    setIsScanning(true);
    try {
      const { allRecords } = await runMetadataScan({ user, profile, isWeekly: false });

      // Update profile stats across all scanned links
      const threatsFound = allRecords.filter((r) => r.result.ranking === "malicious" || r.result.ranking === "suspicious").length;
      const updated = await base44.entities.UserProfile.update(profile.id, {
        total_scans: (profile.total_scans || 0) + allRecords.length,
        total_spent: (profile.total_spent || 0) + 0.25,
        threats_found: (profile.threats_found || 0) + threatsFound,
      });
      setProfile(updated);

      const threatMsg = threatsFound > 0 ? `${threatsFound} threat${threatsFound > 1 ? "s" : ""} found` : "All links clean";
      toast({
        title: `✅ Scan Complete — ${allRecords.length} links checked`,
        description: `${threatMsg} · Results emailed to ${user.email}`,
      });

      await loadScans(user.id);
    } catch (e) {
      toast({
        title: "Scan Failed",
        description: "Could not complete the scan. Try again.",
        variant: "destructive",
      });
    } finally {
      setIsScanning(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">IslandScan</h1>
          <p className="text-sm text-muted-foreground">Email link protection</p>
        </div>
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
          <Shield className="w-5 h-5 text-primary" />
        </div>
      </div>

      {/* Subscription Banner */}
      <SubscriptionBanner
        subscription={subscription}
        onUpgrade={() => setShowSubModal(true)}
      />

      {/* Scan Email */}
      <div className="bg-card rounded-2xl border border-border p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Scanning Inbox
            </span>
          </div>
          {!editingEmail && (
            canChangeEmail() ? (
              <button onClick={() => setEditingEmail(true)} className="flex items-center gap-1 text-xs text-primary font-medium">
                <Pencil className="w-3 h-3" /> Edit
              </button>
            ) : (
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Lock className="w-3 h-3" /> Locked ({daysUntilChange()}d)
              </span>
            )
          )}
        </div>

        {editingEmail ? (
          <div className="flex gap-2">
            <Input
              value={scanEmail}
              onChange={(e) => setScanEmail(e.target.value)}
              placeholder="Enter email to scan"
              className="rounded-xl text-sm flex-1"
              autoFocus
            />
            <Button onClick={handleSaveEmail} disabled={savingEmail} size="sm" className="rounded-xl px-3">
              {savingEmail ? "..." : <Check className="w-4 h-4" />}
            </Button>
            <Button onClick={() => { setScanEmail(profile.scan_email); setEditingEmail(false); }} size="sm" variant="outline" className="rounded-xl px-3">✕</Button>
          </div>
        ) : (
          <p className="text-sm font-medium text-foreground truncate">{profile?.scan_email}</p>
        )}
      </div>

      {/* Scan Button */}
      <ScanButton onScan={handleScan} isScanning={isScanning} />
      <p className="text-center text-xs text-muted-foreground -mt-2">
        $0.25 per manual metadata scan · Results emailed instantly
      </p>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatusCard ranking="malicious" count={rankingCounts.malicious} />
        <StatusCard ranking="suspicious" count={rankingCounts.suspicious} />
        <StatusCard ranking="clean" count={rankingCounts.clean} />
        <StatusCard ranking="unknown" count={rankingCounts.unknown} />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-card rounded-2xl border border-border p-4">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">Total Scans</span>
          </div>
          <p className="text-xl font-heading font-bold">{profile?.total_scans || 0}</p>
        </div>
        <div className="bg-card rounded-2xl border border-border p-4">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="w-4 h-4 text-secondary" />
            <span className="text-xs text-muted-foreground">Total Spent</span>
          </div>
          <p className="text-xl font-heading font-bold">
            ${(profile?.total_spent || 0).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Recent Scans */}
      {recentScans.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-heading font-semibold text-foreground">Recent Scans</h2>
          {recentScans.map((scan) => (
            <ScanResultCard key={scan.id} result={scan} />
          ))}
        </div>
      )}

      {/* Subscription Modal */}
      <SubscriptionModal
        open={showSubModal}
        onClose={() => setShowSubModal(false)}
        user={user}
        onSubscribed={(sub) => setSubscription(sub)}
      />
    </div>
  );
}