import { FiLock, FiMail, FiShield } from "react-icons/fi";
import AdminPasswordForm from "@/components/admin/AdminPasswordForm";
import { PageTitle } from "@/components/admin/ui";
import { adminPage } from "@/lib/admin";
import { currentAdmin } from "@/lib/auth";

export const metadata = { title: "My profile" };

export default adminPage(async () => {
  const admin = await currentAdmin();
  return (
    <>
      <PageTitle title="My profile" />
      <div className="profile-grid">
        <section className="card profile-card">
          <span className="profile-avatar" aria-hidden="true">{admin.email[0].toUpperCase()}</span>
          <h2>{admin.n === 0 ? "Main admin" : "Second admin"}</h2>
          <ul className="profile-facts">
            <li><FiMail aria-hidden="true" /> {admin.email}</li>
            <li><FiShield aria-hidden="true" /> Full access to the admin</li>
            <li><FiLock aria-hidden="true" /> {admin.changed ? "You chose your own password" : "Using the password you were given"}</li>
          </ul>
          <p className="muted small">To change the email address of an admin, ask the person who manages the website.</p>
        </section>
        <section className="card">
          <h2>Change password</h2>
          <p className="muted">Choose a password only you know. After the change, other devices logged in with your account are logged out.</p>
          <AdminPasswordForm />
        </section>
      </div>
    </>
  );
});
