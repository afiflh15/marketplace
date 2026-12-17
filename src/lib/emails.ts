// Builders for the transactional emails the app sends. Each returns the pieces
// sendMail() needs. Amounts are in cents.

function money(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shell(heading: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#eef2f9;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1c2430">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid rgba(0,0,0,.06)">
    <div style="background:#2563eb;padding:16px 24px;color:#fff;font-size:18px;font-weight:bold">Marketplace</div>
    <div style="padding:24px">
      <h1 style="margin:0 0 12px;font-size:20px">${heading}</h1>
      ${bodyHtml}
    </div>
  </div>
  <p style="max-width:520px;margin:12px auto 0;color:#94a3b8;font-size:12px;text-align:center">Sent by Marketplace · Stripe test mode</p>
</body></html>`;
}

// Buyer -> seller message.
export function buildSellerMessageEmail(args: {
  listingTitle: string;
  buyerEmail: string;
  message: string;
}): { subject: string; html: string; text: string; replyTo: string } {
  const { listingTitle, buyerEmail, message } = args;
  const subject = `New message about "${listingTitle}"`;
  const html = shell(
    `New message about "${escapeHtml(listingTitle)}"`,
    `<p style="margin:0 0 12px">A buyer sent you a message about your listing.</p>
     <p style="margin:0 0 4px;color:#64748b;font-size:13px">From</p>
     <p style="margin:0 0 16px"><strong>${escapeHtml(buyerEmail)}</strong></p>
     <p style="margin:0 0 4px;color:#64748b;font-size:13px">Message</p>
     <div style="background:#f1f5f9;border-radius:12px;padding:14px;white-space:pre-wrap">${escapeHtml(message)}</div>
     <p style="margin:16px 0 0;color:#64748b;font-size:13px">Just reply to this email to respond to the buyer.</p>`
  );
  const text = `New message about "${listingTitle}"\n\nFrom: ${buyerEmail}\n\n${message}\n\nReply to this email to respond.`;
  return { subject, html, text, replyTo: buyerEmail };
}

// Sale notification to the seller.
export function buildSellerSaleEmail(args: {
  listingTitle: string;
  buyerEmail: string | null;
  amount: number;
  platformFee: number;
  quantity?: number;
}): { subject: string; html: string; text: string; replyTo?: string } {
  const { listingTitle, buyerEmail, amount, platformFee, quantity = 1 } = args;
  const net = amount - platformFee;
  const subject = `You sold "${listingTitle}"! 🎉`;
  const html = shell(
    `Your item sold! 🎉`,
    `<p style="margin:0 0 16px">Good news — <strong>${escapeHtml(listingTitle)}</strong> was just purchased.</p>
     <table style="width:100%;border-collapse:collapse;font-size:14px">
       <tr><td style="padding:6px 0;color:#64748b">Buyer</td><td style="padding:6px 0;text-align:right">${escapeHtml(buyerEmail ?? "—")}</td></tr>
       <tr><td style="padding:6px 0;color:#64748b">Quantity</td><td style="padding:6px 0;text-align:right">${quantity}</td></tr>
       <tr><td style="padding:6px 0;color:#64748b">Sale total</td><td style="padding:6px 0;text-align:right">${money(amount)}</td></tr>
       <tr><td style="padding:6px 0;color:#64748b">Platform fee (10%)</td><td style="padding:6px 0;text-align:right">- ${money(platformFee)}</td></tr>
       <tr><td style="padding:10px 0 0;border-top:1px solid #e2e8f0;font-weight:bold">You receive</td><td style="padding:10px 0 0;border-top:1px solid #e2e8f0;text-align:right;font-weight:bold">${money(net)}</td></tr>
     </table>
     <p style="margin:16px 0 0;color:#64748b;font-size:13px">The payout goes to your connected Stripe account.</p>`
  );
  const text = `Your item sold!\n\n${listingTitle}\nBuyer: ${buyerEmail ?? "—"}\nQuantity: ${quantity}\nSale total: ${money(amount)}\nPlatform fee (10%): -${money(platformFee)}\nYou receive: ${money(net)}`;
  return { subject, html, text, replyTo: buyerEmail ?? undefined };
}

// Purchase invoice/receipt to the buyer.
export function buildBuyerInvoiceEmail(args: {
  listingTitle: string;
  sellerEmail: string;
  amount: number;
  quantity?: number;
}): { subject: string; html: string; text: string } {
  const { listingTitle, sellerEmail, amount, quantity = 1 } = args;
  const subject = `Your purchase of "${listingTitle}" — payment successful`;
  const html = shell(
    `Payment successful ✓`,
    `<p style="margin:0 0 16px">Thanks for your purchase! Here is your receipt.</p>
     <table style="width:100%;border-collapse:collapse;font-size:14px">
       <tr><td style="padding:6px 0;color:#64748b">Item</td><td style="padding:6px 0;text-align:right">${escapeHtml(listingTitle)}</td></tr>
       <tr><td style="padding:6px 0;color:#64748b">Quantity</td><td style="padding:6px 0;text-align:right">${quantity}</td></tr>
       <tr><td style="padding:6px 0;color:#64748b">Seller</td><td style="padding:6px 0;text-align:right">${escapeHtml(sellerEmail)}</td></tr>
       <tr><td style="padding:10px 0 0;border-top:1px solid #e2e8f0;font-weight:bold">Total paid</td><td style="padding:10px 0 0;border-top:1px solid #e2e8f0;text-align:right;font-weight:bold">${money(amount)}</td></tr>
     </table>
     <p style="margin:16px 0 0;color:#64748b;font-size:13px">This is a Stripe test-mode payment — no real money was charged.</p>`
  );
  const text = `Payment successful\n\nItem: ${listingTitle}\nQuantity: ${quantity}\nSeller: ${sellerEmail}\nTotal paid: ${money(amount)}\n\nStripe test mode — no real money charged.`;
  return { subject, html, text };
}
