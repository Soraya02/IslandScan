import React from "react";
import { Shield, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function ScanButton({ onScan, isScanning }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onScan}
      disabled={isScanning}
      className="w-full bg-primary text-primary-foreground font-heading font-bold text-lg py-4 px-6 rounded-2xl flex items-center justify-center gap-3 shadow-lg shadow-primary/25 disabled:opacity-70 transition-all"
    >
      {isScanning ? (
        <>
          <Loader2 className="w-6 h-6 animate-spin" />
          Scanning Links...
        </>
      ) : (
        <>
          <Shield className="w-6 h-6" />
          Scan Email Links
        </>
      )}
    </motion.button>
  );
}