"use client";
import { useEffect, useRef, useState } from "react";
import { FiDownload, FiX } from "react-icons/fi";
import { LogoImage } from "./Logo";

// A browser may offer its install prompt before React starts, so a small script
// in the page keeps it ready for our own install button.
const KEEP_PROMPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.moyiInstall=e;dispatchEvent(new Event("moyi-install"))});addEventListener("appinstalled",function(){window.moyiInstall=null;window.moyiInstalled=true;dispatchEvent(new Event("moyi-install"))})`;

export function PwaSetup() {
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {
      // Not available here (for example plain HTTP): the website still works normally.
    });
  }, []);
  return <script dangerouslySetInnerHTML={{ __html: KEEP_PROMPT }} />;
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
export function InstallButton({ className = "btn btn-line", children = "Install the app" }) {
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
      <button type="button" className={className} onClick={install}><FiDownload /> {children}</button>
      <dialog ref={dialog} className="install-help" aria-label="Install the app" onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <div>
          <div className="drawer-head">
            <h2>Install the app</h2>
            <button type="button" className="icon-btn" onClick={() => dialog.current.close()} aria-label="Close"><FiX /></button>
          </div>
          <dl>
            <dt>iPhone or iPad</dt>
            <dd>Open this website in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</dd>
            <dt>Android</dt>
            <dd>Open this website in Chrome, tap the <b>three dots</b>, then <b>Install app</b> or <b>Add to Home screen</b>.</dd>
            <dt>Computer</dt>
            <dd>Open this website in Chrome or Edge, then click the <b>install icon</b> in the address bar.</dd>
          </dl>
        </div>
      </dialog>
    </>
  );
}

const KEY = "moyi-install-hidden";

// A small invitation on the home page. Closing it hides it for 30 days.
export default function InstallCard() {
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
    <aside className="install-card" aria-label="Install the app">
      <LogoImage />
      <div>
        <b>Get the Moyi app</b>
        <span className="small">Open us from your home screen.</span>
        <InstallButton className="btn btn-gold btn-sm">Install</InstallButton>
      </div>
      <button type="button" className="install-close" onClick={close} aria-label="Close"><FiX /></button>
    </aside>
  );
}
