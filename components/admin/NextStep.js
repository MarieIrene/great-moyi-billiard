"use client";
import { FiArrowRight, FiCheckCircle, FiXCircle } from "react-icons/fi";
import { Feedback, useAction } from "./ui";
import { formatDay, formatRWF } from "@/lib/format";
import { orderTotals } from "@/lib/workflow";

// Payment the customer says they sent, which staff must find in their MoMo messages.
function paymentCheck(amount, txId) {
  return {
    title: "Check the payment",
    text: `The customer says they paid ${formatRWF(amount)} with MoMo. Transaction ID: ${txId || "none"}. Find it in your MoMo messages before you confirm.`,
    actions: [
      { label: "Payment received", body: { paymentStatus: "paid" }, done: "Payment confirmed", ask: `Did you receive ${formatRWF(amount)} (transaction ${txId})?` },
      { label: "Payment not found", body: { paymentStatus: "unpaid" }, done: "The customer is asked to send it again", line: true },
    ],
  };
}

const collect = (amount) => ({ label: "Payment received", body: { paymentStatus: "paid" }, done: "Payment confirmed", ask: `Did you receive ${formatRWF(amount)}?`, line: true });

function orderStep(o) {
  const { final, total } = orderTotals(o);
  const unpaid = o.paymentStatus === "unpaid" && total > 0;
  const cancel = { label: "Cancel order", body: { status: "cancelled" }, done: "Order cancelled", danger: true, ask: `Cancel ${o.ref}? Reserved stock goes back to the shop.${o.paymentStatus === "paid" ? " The customer already paid: remember to refund them." : ""}` };
  if (o.status === "cancelled") return { title: "This order is cancelled", text: "Nothing more to do. Any stock it reserved is back in the shop.", actions: [{ label: "Reopen order", body: { status: "new" }, done: "Order reopened", line: true }] };
  if (o.paymentStatus === "submitted") return paymentCheck(total, o.txId);
  switch (o.status) {
    case "new":
      if (!final) return { title: "Set the prices", text: "Some prices or the delivery fee are missing. Enter them below and save. Then confirm the order, and the customer can pay.", actions: [cancel] };
      return {
        title: "Confirm the order",
        text: `Check that the items are in stock and the ${o.fulfilment === "pickup" ? "pickup" : "delivery address"} is right, then confirm. The customer is told and can pay ${formatRWF(total)}.`,
        actions: [{ label: "Confirm order", body: { status: "confirmed" }, done: "Order confirmed" }, cancel],
      };
    case "confirmed":
      return { title: "Prepare the order", text: `Get the items ready.${unpaid ? " The customer has not paid yet: they can pay on their order page, or when they receive it." : ""}`, actions: [{ label: "Start preparing", body: { status: "preparing" }, done: "Marked as being prepared" }, cancel] };
    case "preparing":
      return o.fulfilment === "pickup"
        ? { title: "Hand it over", text: "When it is ready, tell the customer to come and collect it.", actions: [{ label: "Ready for pickup", body: { status: "out" }, done: "Marked as ready for pickup" }, cancel] }
        : { title: "Deliver it", text: `When it leaves for ${o.location}, mark it as on the way.`, actions: [{ label: "Out for delivery", body: { status: "out" }, done: "Marked as on the way" }, cancel] };
    case "out":
      return {
        title: "Finish the order",
        text: `When the customer has it${o.fulfilment === "pickup" ? "" : " and it is installed"}, mark it as completed.${unpaid ? ` They still owe ${formatRWF(total)}: confirm it when you receive it.` : ""}`,
        actions: [{ label: "Mark as completed", body: { status: "completed" }, done: "Order completed" }, ...(unpaid ? [collect(total)] : [])],
      };
    default:
      return unpaid
        ? { title: "Collect the payment", text: `The order is completed but ${formatRWF(total)} is still unpaid.`, actions: [collect(total)] }
        : { title: "All done", text: "This order is completed and paid.", actions: [], finished: true };
  }
}

function bookingStep(b) {
  const unpaid = b.paymentStatus === "unpaid" && b.price > 0;
  const cancel = { label: "Cancel booking", body: { status: "cancelled" }, done: "Booking cancelled", danger: true, ask: `Cancel ${b.ref}? The time becomes free again.` };
  const noPrice = b.price == null ? " Set the price below so the customer can pay." : "";
  if (b.status === "cancelled") return { title: "This booking is cancelled", text: "Nothing more to do.", actions: [{ label: "Reopen booking", body: { status: "pending" }, done: "Booking reopened", line: true }] };
  if (b.paymentStatus === "submitted") return paymentCheck(b.price, b.txId);
  switch (b.status) {
    case "pending":
      return {
        title: "Confirm the booking",
        text: `Check that someone is free on ${formatDay(b.date)} at ${b.time}${b.atShowroom ? " at the showroom" : `, at ${b.location}`}. If you need another time, change the date below and save first. You can also choose the team member and the price below.`,
        actions: [{ label: "Confirm booking", body: { status: "confirmed" }, done: "Booking confirmed" }, cancel],
      };
    case "confirmed":
      return { title: "Do the work", text: `${b.technician ? `${b.technician} goes` : "Choose a team member below, then go"} on ${formatDay(b.date)} at ${b.time}. Start it when the work begins.${noPrice}`, actions: [{ label: "Start the work", body: { status: "in_progress" }, done: "Work started" }, cancel] };
    case "in_progress":
      return { title: "Finish the work", text: `When the work is done, mark it as completed.${unpaid ? ` The customer still owes ${formatRWF(b.price)}.` : noPrice}`, actions: [{ label: "Mark as completed", body: { status: "completed" }, done: "Booking completed" }, ...(unpaid ? [collect(b.price)] : [])] };
    default:
      if (unpaid) return { title: "Collect the payment", text: `The work is done but ${formatRWF(b.price)} is still unpaid.`, actions: [collect(b.price)] };
      if (b.price == null) return { title: "Set the price if needed", text: "The work is done. If the customer must pay, enter the price below and save.", actions: [] };
      return { title: "All done", text: "This booking is completed and paid.", actions: [], finished: true };
  }
}

export default function NextStep({ kind, record, onSaved }) {
  const { run, busy, error, done } = useAction();
  const step = kind === "orders" ? orderStep(record) : bookingStep(record);

  async function act(a) {
    if (a.ask && !window.confirm(a.ask)) return;
    const data = await run(`/api/admin/data/${kind}/${record.id}`, "PATCH", a.body, `${a.done}. The customer sees it on their page.`);
    if (data?.item) onSaved(data.item);
  }

  return (
    <section className={`next-step${step.finished ? " next-step-done" : ""}`} aria-label="What to do next">
      <p className="next-step-kicker">{step.finished ? <FiCheckCircle aria-hidden="true" /> : <FiArrowRight aria-hidden="true" />} What to do next</p>
      <h3>{step.title}</h3>
      <p>{step.text}</p>
      {step.actions.length > 0 && (
        <div className="actions">
          {step.actions.map((a) => (
            <button key={a.label} type="button" disabled={busy} onClick={() => act(a)}
              className={a.danger ? "text-btn danger" : a.line ? "btn btn-line btn-sm" : "btn btn-gold btn-sm"}>
              {a.danger && <FiXCircle aria-hidden="true" />} {a.label}
            </button>
          ))}
        </div>
      )}
      <Feedback error={error} done={done} />
    </section>
  );
}
