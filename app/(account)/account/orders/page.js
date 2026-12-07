import Link from "next/link";
import { ClaimForm } from "@/components/AccountForms";
import RecordList from "../records";
import { loadAccount } from "../data";
import { getLang, getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("My orders"), robots: { index: false } };
}

export default async function OrdersPage() {
  const [{ orders, user }, t, lang] = await Promise.all([loadAccount(), getT(), getLang()]);
  return (
    <div className="acc-page">
      <div className="acc-hello">
        <div><h1>{t("My orders")}</h1><p>{t("Follow each order, pay for it, or ask us about it.")}</p></div>
        <div className="actions"><Link href="/products" className="btn btn-gold">{t("Browse the shop")}</Link></div>
      </div>
      {orders.length === 0 ? <p className="notice">{t("You have no orders yet.")}</p> : <RecordList list={orders} t={t} lang={lang} seenAt={user.ordersSeenAt || null} />}
      <ClaimForm />
    </div>
  );
}
