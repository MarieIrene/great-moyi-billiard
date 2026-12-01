// Starting content. Once something is edited in the admin, the saved version is used instead.
const service = (id, name, icon, summary, description, atShowroom = false) => ({
  id, name, icon, summary, description, atShowroom, price: null, duration: "", active: true,
});

export const seedServices = [
  service("delivery-moving", "Delivery & moving", "truck", "New tables brought to your door, and existing tables moved safely to a new place.", "Our team and vehicles handle the whole move. Delivery is free in our service areas."),
  service("installation", "Installation", "settings", "Your table assembled, levelled and ready for the first break.", "We assemble and level the table so it plays true from day one. Installation is free in our service areas."),
  service("repair", "Table repair", "tool", "Torn cloth, loose rails, damaged pockets or a broken coin mechanism.", "Tell us what is wrong when you book, so the team comes prepared."),
  service("renovation", "Renovation", "refresh", "New cloth, a new finish and new parts for an older table.", "Renovation refreshes the look and the play of a table you already own."),
  service("maintenance", "Maintenance visit", "calendar", "A check-up that keeps your tables clean, level and earning.", "Regular visits catch small problems before they stop play."),
  service("customization", "Customization", "edit", "Your logo, your token value, and coins or Mobile Money.", "We can add your branding, change token values to 100, 200 or 300 RWF, set 1, 2 or 3 coins per game, or switch the table to Mobile Money."),
  service("showroom-visit", "Showroom visit", "pin", "See the tables in person and get advice before you buy.", "Tell us when you are coming so someone from the team is ready for you.", true),
];

const faq = (id, question, answer) => ({ id, question, answer, active: true });

export const seedFaqs = [
  faq("how-to-order", "How do I order a table?", "Add the table to your cart, log in or create a free account, and send the order. Our team confirms stock, the final price and delivery. After that you pay, and you can follow every step in My account."),
  faq("payment", "How do I pay?", "You pay with Mobile Money (MoMo) after our team has confirmed your order. Open the order in My account to see the amount and pay."),
  faq("delivery", "Is delivery free?", "Delivery and installation are free in our service areas. If you are outside those areas, our team tells you the cost before you pay."),
  faq("price-on-request", "Why do some products say “Price on request”?", "Our team needs to confirm the price for the size and options you want. Add the product to your cart and we will send you the exact price. You pay nothing until you agree."),
  faq("guarantee", "Is there a guarantee?", "Yes, every table includes a guarantee period. Ask our team how long it lasts for the model you choose."),
  faq("smart-table", "What is a Smart Pooltable?", "It is a pool table that players pay to use, with coins or Mobile Money. You choose the token value (100, 200 or 300 RWF) and whether a game takes 1, 2 or 3 coins."),
];
