import { redirect } from "next/navigation";
import { FiCheck } from "react-icons/fi";
import AuthForm from "./AuthForm";
import PageHead from "./PageHead";
import { getViewer } from "@/lib/accounts";

// Only plain paths on this website, so a link can never send someone elsewhere after login.
const safeNext = (v) => (typeof v === "string" && /^\/(?!\/)[\w\-/?=&]*$/.test(v) && !v.startsWith("/admin") ? v : "");

export default async function AuthPage({ mode, searchParams }) {
  const [params, viewer] = await Promise.all([searchParams, getViewer()]);
  const next = safeNext(params.next);
  if (viewer) redirect(viewer.role === "admin" ? "/admin" : next || "/account");
  return (
    <>
      <PageHead title={mode === "register" ? "Create your account" : "Log in"} scene={mode === "register" ? "rack" : "break"}>
        {mode === "register" ? "It is free and takes less than a minute." : "Customers and staff use the same login."}
      </PageHead>
      <section className="section-tight container auth">
        <AuthForm key={mode} mode={mode} next={next} />
        <aside>
          <h2>With your account you can</h2>
          <ul className="ticks">
            <li><FiCheck /> Order pool tables and book our team</li>
            <li><FiCheck /> See all your orders and bookings in one place</li>
            <li><FiCheck /> Follow, pay for or cancel them without typing a reference</li>
            <li><FiCheck /> Order faster, because your details are already filled in</li>
          </ul>
        </aside>
      </section>
    </>
  );
}
