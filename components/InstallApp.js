"use client";
import { useEffect, useRef, useState } from "react";
import { FiDownload, FiX } from "react-icons/fi";
import { LogoImage } from "./Logo";
import { useT } from "./Prefs";

// Registers the service worker. The script that keeps the browser's install
// prompt ready is in lib/pwa.js, added by the root layout.
export function PwaSetup() {
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {
      // Not available here (for example plain HTTP): the website still works normally.
    });
  }, []);
  return null;
}

function useInstall() {
  const [state, setState] = useState({ installed: true, canPrompt: false, ios: false });
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const read = () => setState({
      installed: Boolean(window.moyiInstalled || standalone.matches || navigator.standalone),
      canPrompt: Boolean(window.moyiInstall),
      ios,
    });
    read();
    window.addEventListener("moyi-install", read);
    return () => window.removeEventListener("moyi-install", read);
  }, []);
  return state;
}

// Opens the browser's own install prompt, or explains the steps when there is none.
export function InstallButton({ className = "btn btn-line", children }) {
  const t = useT();
  const { installed } = useInstall();
  const dialog = useRef(null);
  if (installed) return null;

  async function install() {
    const prompt = window.moyiInstall;
    if (!prompt) return dialog.current.showModal();
    window.moyiInstall = null; // a prompt can only be used once
    await prompt.prompt();
    window.dispatchEvent(new Event("moyi-install"));
  }

  return (
    <>
      <button type="button" className={className} onClick={install}><FiDownload /> {children || t("Install the app")}</button>
      <dialog ref={dialog} className="install-help" aria-label={t("Install the app")} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <div>
          <div className="drawer-head">
            <h2>{t("Install the app")}</h2>
            <button type="button" className="icon-btn" onClick={() => dialog.current.close()} aria-label={t("Close")}><FiX /></button>
          </div>
          <dl>
            <dt>{t("iPhone or iPad")}</dt>
            <dd>{t("Open this website in Safari, tap Share, then Add to Home Screen.")}</dd>
            <dt>Android</dt>
            <dd>{t("Open this website in Chrome, tap the three dots, then Install app or Add to Home screen.")}</dd>
            <dt>{t("Computer")}</dt>
            <dd>{t("Open this website in Chrome or Edge, then click the install icon in the address bar.")}</dd>
          </dl>
        </div>
      </dialog>
    </>
  );
}

const KEY = "moyi-install-hidden";

// A small invitation on the home page. Closing it hides it for 30 days.
export default function InstallCard() {
  const t = useT();
  const { installed, canPrompt, ios } = useInstall();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let hiddenUntil = 0;
    try {
      hiddenUntil = Number(localStorage.getItem(KEY)) || 0;
    } catch {
      // Storage is blocked: the card can still be closed for this visit.
    }
    if (hiddenUntil > Date.now()) return;
    const timer = setTimeout(() => setShow(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  function close() {
    setShow(false);
    try {
      localStorage.setItem(KEY, String(Date.now() + 30 * 86400000));
    } catch {
      // Storage is blocked: nothing to save.
    }
  }

  if (!show || installed || !(canPrompt || ios)) return null;
  return (
    <aside className="install-card" aria-label={t("Install the app")}>
      <LogoImage />
      <div>
        <b>{t("Get the Moyi app")}</b>
        <span className="small">{t("Open us from your home screen.")}</span>
        <InstallButton className="btn btn-gold btn-sm">{t("Install")}</InstallButton>
      </div>
      <button type="button" className="install-close" onClick={close} aria-label={t("Close")}><FiX /></button>
    </aside>
  );
}
