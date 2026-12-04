// A browser may offer its install prompt before React starts, so a small script
// in the page (added by the root layout with next/script) keeps it ready for our own install button.
export const KEEP_PROMPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.moyiInstall=e;dispatchEvent(new Event("moyi-install"))});addEventListener("appinstalled",function(){window.moyiInstall=null;window.moyiInstalled=true;dispatchEvent(new Event("moyi-install"))})`;
