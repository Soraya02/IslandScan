import { base44 } from "@/api/base44Client";

const SCAN_COST = 0.25;

const rankingEmoji = {
  malicious: "🚨",
  suspicious: "⚠️",
  clean: "✅",
  unknown: "❓",
};

const rankingLabel = {
  malicious: "MALICIOUS",
  suspicious: "SUSPICIOUS",
  clean: "CLEAN",
  unknown: "UNKNOWN",
};

/**
 * Runs a single metadata scan via AI, saves the result, fires email, creates notification.
 * Returns the scan record.
 */
const PROTOTYPE_DISCLAIMER = `
<div style="background: #fffbeb; border: 1px solid #fcd34d; padding: 14px 32px; border-bottom: 1px solid #e5e7eb;">
  <p style="color: #92400e; font-size: 12px; font-weight: 600; margin: 0;">⚠️ Prototype Notice</p>
  <p style="color: #92400e; font-size: 12px; margin: 4px 0 0;">This is a demonstration app. LinkGuard does <strong>not</strong> actually access, read, or connect to your email inbox. Scan results are AI-simulated metadata analyses for illustrative purposes only. Real email scanning would require OAuth inbox access and additional security measures.</p>
</div>`;

export async function runMetadataScan({ user, profile, isWeekly = false }) {
  const result = await base44.integrations.Core.InvokeLLM({
    prompt: `You are LinkGuard, an expert email link security scanner. Perform a realistic metadata-only simulated scan of email links for inbox: ${profile.scan_email}.

Simulate scanning between 2 and 5 email links found in a typical inbox. Return a batch of results — ensure variety: some clean, at least one suspicious or malicious among them, and optionally some unknown. Each link should come from a different realistic email.

For each link provide:
1. A realistic email subject line
2. A realistic URL from that email
3. A threat ranking: "malicious", "suspicious", "clean", or "unknown"
4. A concise explanation (2-3 sentences) referencing metadata signals: domain age, SSL issuer, WHOIS anomalies, redirect chain depth, domain reputation, typosquatting, blocklist matches
5. Bullet-point metadata signals checked

Be specific and technical but readable.`,
    response_json_schema: {
      type: "object",
      properties: {
        links: {
          type: "array",
          items: {
            type: "object",
            properties: {
              email_subject: { type: "string" },
              link_url: { type: "string" },
              ranking: { type: "string", enum: ["malicious", "suspicious", "clean", "unknown"] },
              explanation: { type: "string" },
              metadata_signals: { type: "array", items: { type: "string" } },
            },
            required: ["email_subject", "link_url", "ranking", "explanation", "metadata_signals"],
          },
        },
      },
      required: ["links"],
    },
  });

  const links = result.links || [];
  const scanRecords = [];

  for (const link of links) {
    const fullDetails = `${link.explanation}\n\n${link.metadata_signals.map((s) => `• ${s}`).join("\n")}`;

    const scanRecord = await base44.entities.ScanResult.create({
      user_id: user.id,
      email_subject: link.email_subject,
      link_url: link.link_url,
      ranking: link.ranking,
      scan_type: isWeekly ? "weekly_automated" : "metadata",
      cost: isWeekly ? 0 : SCAN_COST / links.length,
      details: fullDetails,
      notified: true,
    });

    scanRecords.push({ scanRecord, result: link });

    if (link.ranking === "malicious" || link.ranking === "suspicious") {
      await base44.entities.Notification.create({
        user_id: user.id,
        scan_id: scanRecord.id,
        title: link.ranking === "malicious" ? "🚨 Malicious Link Detected" : "⚠️ Suspicious Link Found",
        message: `A ${link.ranking} link was found in "${link.email_subject}". Tap to view details.`,
        ranking: link.ranking,
        read: false,
      });
    }
  }

  // Build email summary for all scanned links
  const rankingColors = { malicious: "#dc2626", suspicious: "#d97706", clean: "#16a34a", unknown: "#6b7280" };

  const linksHtml = links.map((link) => {
    const emoji = rankingEmoji[link.ranking] || "❓";
    const label = rankingLabel[link.ranking] || "UNKNOWN";
    const rankColor = rankingColors[link.ranking] || "#6b7280";
    const signalsList = (link.metadata_signals || []).map((s) => `<li style="margin-bottom:4px;">${s}</li>`).join("");
    return `
<div style="background:#fff; border:1px solid #e5e7eb; border-radius:8px; padding:16px 20px; margin-bottom:16px;">
  <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
    <span style="background:${rankColor}18; border:1px solid ${rankColor}; border-radius:999px; padding:4px 14px; color:${rankColor}; font-size:13px; font-weight:700;">${emoji} ${label}</span>
  </div>
  <p style="margin:0 0 4px; color:#111827; font-size:13px; font-weight:600;">${link.email_subject}</p>
  <p style="margin:0 0 10px; color:#6b7280; font-size:11px; word-break:break-all;">${link.link_url}</p>
  <p style="margin:0 0 8px; color:#374151; font-size:12px; line-height:1.6;">${link.explanation}</p>
  <ul style="color:#374151; font-size:12px; line-height:1.7; margin:0; padding-left:16px;">${signalsList}</ul>
  ${link.ranking === "malicious" || link.ranking === "suspicious" ? `<p style="margin:10px 0 0; color:#991b1b; font-size:12px; font-weight:600;">⚠️ Do not click this link. Mark as phishing and delete.</p>` : ""}
</div>`;
  }).join("");

  const emailBody = `
<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f9fafb; border-radius: 12px; overflow: hidden;">
  <div style="background: #14532d; padding: 28px 32px; text-align: center;">
    <h1 style="color: #fff; margin: 0; font-size: 24px;">🔒 LinkGuard</h1>
    <p style="color: #86efac; margin: 6px 0 0; font-size: 13px;">${isWeekly ? "Weekly Automated Scan Report" : "Scan Result Report"} — ${links.length} link${links.length !== 1 ? "s" : ""} scanned</p>
  </div>
  ${PROTOTYPE_DISCLAIMER}
  <div style="background: #fff; padding: 20px 32px;">
    <h2 style="color:#111827; font-size:15px; margin:0 0 16px; font-weight:700;">Scan Results</h2>
    ${linksHtml}
  </div>
  <div style="background: #f3f4f6; padding: 20px 32px; text-align: center;">
    <p style="color: #9ca3af; font-size: 11px; margin: 0;">LinkGuard — Email Link Protection (Prototype)</p>
    <p style="color: #9ca3af; font-size: 11px; margin: 4px 0 0;">Scanned on ${new Date().toLocaleString()} · $${SCAN_COST.toFixed(2)} per manual scan</p>
  </div>
</div>`.trim();

  await base44.integrations.Core.SendEmail({
    to: user.email,
    from_name: "LinkGuard Security",
    subject: `🔒 LinkGuard Scan: ${links.length} link${links.length !== 1 ? "s" : ""} checked — ${new Date().toLocaleDateString()}`,
    body: emailBody,
  });

  // Return all records; callers that expect { result } get the first for backwards compat
  const firstThreat = scanRecords.find((r) => r.result.ranking === "malicious" || r.result.ranking === "suspicious") || scanRecords[0];
  return { scanRecord: firstThreat?.scanRecord, result: firstThreat?.result, allRecords: scanRecords };
}

/**
 * Checks if a subscriber is due for their weekly scan and runs it.
 */
export async function checkAndRunWeeklyScan({ user, profile, subscription }) {
  if (!subscription || subscription.status !== "active") return null;

  const now = new Date();
  const subEnd = new Date(subscription.end_date);
  if (now > subEnd) return null;

  const lastScan = profile.last_weekly_scan ? new Date(profile.last_weekly_scan) : null;
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // Due if never scanned, or last scan was more than 7 days ago
  if (lastScan && lastScan > sevenDaysAgo) return null;

  const { scanRecord, result } = await runMetadataScan({ user, profile, isWeekly: true });

  // Update last_weekly_scan on profile
  await base44.entities.UserProfile.update(profile.id, {
    last_weekly_scan: now.toISOString(),
  });

  return { scanRecord, result };
}