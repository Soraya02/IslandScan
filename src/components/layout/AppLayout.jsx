import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import BottomNav from "./BottomNav";

export default function AppLayout() {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const loadUnread = async () => {
      try {
        const me = await base44.auth.me();
        const notifications = await base44.entities.Notification.filter({
          user_id: me.id,
          read: false,
        });
        setUnreadCount(notifications.length);
      } catch (e) {}
    };
    loadUnread();

    const unsub = base44.entities.Notification.subscribe((event) => {
      if (event.type === "create") {
        setUnreadCount((c) => c + 1);
      }
      if (event.type === "update" && event.data?.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    });
    return unsub;
  }, []);

  return (
    <div className="min-h-screen bg-background font-body">
      <div className="max-w-lg mx-auto pb-20">
        <Outlet />
      </div>
      <BottomNav unreadCount={unreadCount} />
    </div>
  );
}