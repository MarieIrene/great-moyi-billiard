// Sends JSON to our API and throws a readable error when something fails.
export async function send(url, body, method = "POST") {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

// Logs out customers and staff, then loads a fresh page.
export async function logout(next) {
  try {
    await send("/api/auth/logout");
    window.location.assign(next);
  } catch (err) {
    window.alert(`You are still logged in. ${err.message}`);
  }
}

// Remembers this device's own orders and bookings so they are easy to track.
const KEY = "moyi-refs";

export function savedRefs() {
  try {
    const refs = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(refs) ? refs : [];
  } catch {
    return [];
  }
}

export function rememberRef(ref, phone) {
  try {
    const others = savedRefs().filter((r) => r.ref !== ref);
    localStorage.setItem(KEY, JSON.stringify([{ ref, phone }, ...others].slice(0, 10)));
  } catch {
    // Storage is blocked: the customer can still type the reference.
  }
}
