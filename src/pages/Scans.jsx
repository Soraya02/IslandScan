import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { BarChart3, Filter } from "lucide-react";
import ScanResultCard from "@/components/scans/ScanResultCard";

const filters = ["all", "malicious", "suspicious", "clean", "unknown"];

export default function Scans() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");

  useEffect(() => {
    loadScans();
  }, []);

  const loadScans = async () => {
    try {
      const me = await base44.auth.me();
      const results = await base44.entities.ScanResult.filter(
        { user_id: me.id },
        "-created_date",
        50
      );
      setScans(results);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = activeFilter === "all" ? scans : scans.filter((s) => s.ranking === activeFilter);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
          <BarChart3 className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-heading font-bold text-foreground">Scan History</h1>
          <p className="text-xs text-muted-foreground">{scans.length} total scans</p>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium capitalize whitespace-nowrap transition-all ${
              activeFilter === f
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Filter className="w-10 h-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground">
            {scans.length === 0 ? "No scans yet. Run your first scan from the dashboard." : "No scans match this filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((scan) => (
            <ScanResultCard key={scan.id} result={scan} />
          ))}
        </div>
      )}
    </div>
  );
}