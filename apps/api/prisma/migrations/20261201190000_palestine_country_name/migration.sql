-- Palestine is shown as "Occupied Palestinian Territories"; IL and older names resolve to it.
UPDATE "User" SET "country" = 'Occupied Palestinian Territories'
WHERE "country" IN ('Israel', 'IL', 'PS', 'Palestine', 'State of Palestine', 'Palestine, State of', 'فلسطين', 'إسرائيل');
UPDATE "Opportunity" SET "country" = 'Occupied Palestinian Territories'
WHERE "country" IN ('Israel', 'IL', 'PS', 'Palestine', 'State of Palestine', 'Palestine, State of', 'فلسطين', 'إسرائيل');
