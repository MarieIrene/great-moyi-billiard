"use client";
import { useEffect } from "react";

// The website used to install a service worker (for the app version). This removes
// it from browsers that still have it, so every visit loads fresh from the server.
export default function RemoveServiceWorker() {
  useEffect(() => {
    navigator.serviceWorker?.getRegistrations().then((list) => list.forEach((r) => r.unregister())).catch(() => {});
  }, []);
  return null;
}
