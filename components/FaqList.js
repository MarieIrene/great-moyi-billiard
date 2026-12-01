export default function FaqList({ faqs }) {
  return (
    <div className="faq">
      {faqs.map((f) => (
        <details key={f.id} name="faq">
          <summary>{f.question}</summary>
          <p>{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
