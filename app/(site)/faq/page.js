import ContactLink from "@/components/ContactLink";
import FaqList from "@/components/FaqList";
import PageHead from "@/components/PageHead";
import { getFaqs } from "@/lib/db";

export const metadata = { title: "Questions and answers" };

export default async function FaqPage() {
  return (
    <>
      <PageHead title="Questions and answers" scene="chalk" />
      <section className="section-tight container narrow">
        <FaqList faqs={(await getFaqs()).filter((f) => f.active)} />
        <div className="notice service-help">
          <p><b>Still have a question?</b> Our team is happy to help.</p>
          <ContactLink text="Hello, I have a question." />
        </div>
      </section>
    </>
  );
}
