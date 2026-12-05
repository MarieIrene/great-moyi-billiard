import ContactLink from "@/components/ContactLink";
import FaqList from "@/components/FaqList";
import PageHead from "@/components/PageHead";
import { getFaqs } from "@/lib/db";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Questions and answers") };
}

export default async function FaqPage() {
  const [faqs, t] = await Promise.all([getFaqs(), getT()]);
  return (
    <>
      <PageHead title={t("Questions and answers")} scene="chalk" />
      <section className="section-tight container narrow">
        <FaqList faqs={faqs.filter((f) => f.active)} />
        <div className="notice service-help">
          <p><b>{t("Still have a question?")}</b> {t("Our team is happy to help.")}</p>
          <ContactLink />
        </div>
      </section>
    </>
  );
}
