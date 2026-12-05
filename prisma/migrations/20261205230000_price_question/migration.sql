-- Products without a price no longer say "Price on request", so the matching
-- question is reworded. Only changed if staff have not edited it in the admin.
UPDATE "Faq" SET "question" = 'Why do some products have no price?', "answer" = 'We are still adding their prices. You can already add them to your cart: our team sends you the exact price for the size and options you want, and you pay nothing until you agree.'
WHERE "id" = 'price-on-request' AND "question" = 'Why do some products say “Price on request”?';
