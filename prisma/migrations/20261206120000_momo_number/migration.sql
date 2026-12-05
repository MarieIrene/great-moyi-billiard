-- Customers pay with MoMo on +250 790 194 868. Only filled in when staff have
-- not entered a MoMo number in Admin -> Settings yet.
UPDATE "Setting"
SET "data" = jsonb_set("data"::jsonb, '{momoCode}', '"+250 790 194 868"'::jsonb), "updatedAt" = NOW()
WHERE "id" = 1 AND COALESCE("data"::jsonb ->> 'momoCode', '') = '';
