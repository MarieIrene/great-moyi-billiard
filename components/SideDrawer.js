"use client";
import { useEffect, useRef } from "react";
import { FiX } from "react-icons/fi";
import { useT } from "./Prefs";

// A panel that slides in from the side of the screen: the phone menu and the
// dashboard menu. A <dialog> opens above everything, keeps keyboard focus inside
// and closes with Escape; a tap on the dimmed page closes it too.
export default function SideDrawer({ open, onClose, label, head, side = "left", children }) {
  const t = useT();
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`side-drawer side-drawer-${side}`}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="side-drawer-inner">
        <div className="side-drawer-head">
          {head}
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("Close menu")}><FiX /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
