import { getSettings } from "@/lib/db";
import { GOLD_DARK, GOLD_INK, GOLD_LIGHT, PAPER, PRIMARY, SECONDARY, SOFT, site, telLink, whatsappLink } from "@/lib/site";

export const dynamic = "force-dynamic";

const escape = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// The service worker saves this page on the device and shows it without internet.
// It must work alone, so its styles are inside it.
export async function GET() {
  const s = await getSettings();
  const wa = whatsappLink(s);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="${PAPER}">
<meta name="robots" content="noindex">
<title>No internet | ${escape(site.shortName)}</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; min-height: 100dvh; display: grid; place-content: center; justify-items: center; gap: 14px; padding: 24px 20px; background: radial-gradient(ellipse at 50% 0%, #fcf3e0, transparent 60%), ${SOFT}; color: ${PRIMARY}; font: 17px/1.5 system-ui, sans-serif; text-align: center; }
img { width: min(230px, 60vw); height: auto; }
h1 { margin: 0; font-size: clamp(1.6rem, 6vw, 2.2rem); line-height: 1.15; color: ${GOLD_INK}; }
p { margin: 0; max-width: 38ch; }
svg { width: min(340px, 100%); border-bottom: 3px solid ${SECONDARY}; }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 8px; }
.actions > * { min-height: 48px; padding: 11px 22px; border: 2px solid ${SECONDARY}; border-radius: 9px; background: white; color: ${PRIMARY}; font: inherit; font-weight: 700; text-decoration: none; cursor: pointer; }
.actions button { background: linear-gradient(135deg, ${GOLD_LIGHT}, ${SECONDARY} 60%, ${GOLD_DARK}); border-color: ${GOLD_DARK}; color: ${PRIMARY}; }
:focus-visible { outline: 3px solid ${GOLD_INK}; outline-offset: 3px; }
@media (prefers-reduced-motion: no-preference) {
  .ball { animation: roll 5s ease-in-out infinite alternate; }
  .spin { animation: spin 5s ease-in-out infinite alternate; }
}
@keyframes roll { to { transform: translateX(260px); } }
@keyframes spin { to { transform: rotate(745deg); } }
</style>
</head>
<body>
<img src="/logo.webp" alt="Moyi Billiards" width="756" height="578">
<svg viewBox="0 0 340 46" aria-hidden="true"><g transform="translate(40 26)"><g class="ball"><g class="spin">
<circle r="19" fill="${PRIMARY}" stroke="${SECONDARY}" stroke-width="2"/><circle r="10" fill="white"/><text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="${PRIMARY}">8</text>
</g></g></g></svg>
<h1>You have no internet</h1>
<p>Your cart is still saved on this device. This page will open again when you are back online.</p>
<div class="actions">
<button type="button" onclick="location.reload()">Try again</button>
${s.phone ? `<a href="${escape(telLink(s.phone))}">Call ${escape(s.phone)}</a>` : ""}
${!s.phone && wa ? `<a href="${escape(wa)}">WhatsApp</a>` : ""}
</div>
<script>
// Phones do not always say when the internet is back, so this also checks for itself.
function check() {
  if (location.pathname === "/offline" || document.hidden) return;
  fetch("/manifest.webmanifest", { method: "HEAD", cache: "no-store" }).then(function (r) { if (r.ok) location.reload(); }).catch(function () {});
}
addEventListener("online", check);
setInterval(check, 5000);
</script>
</body>
</html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
