import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoImage } from "@/components/Logo";
import PrintButton from "@/components/admin/PrintButton";
import { adminPage } from "@/lib/admin";
import { getOrders, getSettings } from "@/lib/db";
import { formatRWF, formatWhen } from "@/lib/format";
import { site } from "@/lib/site";
import { PAYMENT_STATUSES, labelOf, orderTotals } from "@/lib/workflow";

export const metadata = { title: "Order summary" };

export default adminPage(async ({ params }) => {
  const { id } = await params;
  const [orders, settings] = await Promise.all([getOrders(), getSettings()]);
  const order = orders.find((o) => o.id === id);
  if (!order) notFound();
  const totals = orderTotals(order);
  return (
    <>
      <div className="actions no-print">
        <Link href={`/admin/orders?open=${id}`} className="btn btn-line btn-sm">Back to the order</Link>
        <PrintButton />
      </div>
      <article className="sheet">
        <header>
          <LogoImage className="sheet-logo" />
          <div>
            <h1>{site.name}</h1>
            <p>{[settings.address, settings.landmark].filter(Boolean).join(", ")}<br />{[settings.phone, settings.email].filter(Boolean).join(", ")}</p>
          </div>
          <div><h2>Order summary</h2><p>{order.ref}<br />{formatWhen(order.createdAt)}</p></div>
        </header>
        <p>
          <b>{order.name}</b><br />{order.phone}<br />
          {order.fulfilment === "pickup" ? "Pickup at the showroom" : order.location}
        </p>
        <table className="lines">
          <thead><tr><th>Item</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
          <tbody>
            {order.items.map((i, n) => (
              <tr key={n}>
                <td>{i.name}{i.size && ` (${i.size})`}</td>
                <td>{i.qty}</td>
                <td>{i.unitPrice == null ? "To confirm" : formatRWF(i.unitPrice)}</td>
                <td>{i.unitPrice == null ? "To confirm" : formatRWF(i.unitPrice * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {totals.discount > 0 && <p className="sum-row"><span>Discount</span><span>−{formatRWF(totals.discount)}</span></p>}
        <p className="sum-row"><span>Delivery</span><span>{order.deliveryFee == null ? "To confirm" : order.deliveryFee ? formatRWF(order.deliveryFee) : "Free"}</span></p>
        <p className="sum-row sum-total"><span>{totals.final ? "Total" : "Total so far"}</span><b>{formatRWF(totals.total)}</b></p>
        <p className="sum-row"><span>Payment</span><span>{labelOf(PAYMENT_STATUSES, order.paymentStatus)}</span></p>
        <p className="small muted">This is an order summary. It is not an EBM tax invoice.</p>
      </article>
    </>
  );
});
