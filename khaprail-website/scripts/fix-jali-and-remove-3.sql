-- 2026-12-24  Run in Supabase SQL editor (project rnmkbiweqjdgdmqavaso)
begin;
-- 1) Remove the 3 products crossed out on /categories/kitchen-wall-tiles-concrete
delete from product_images where product_id in (
 '5b921648-a571-4d3f-9cb6-a2098d191d71',  -- natural-terracotta-octagon-6x6-inch-kitchen-wall-tiles
 '1b693e25-ee64-408e-bc48-f1a70e1e58fd',  -- natural-clay-bricks-kitchen-wall-tiles
 '930bbe40-ca56-42de-8ecc-eda38f96a607'); -- natural-terracotta-multi-list-kitchen-wall-tiles
delete from products where id in (
 '5b921648-a571-4d3f-9cb6-a2098d191d71',
 '1b693e25-ee64-408e-bc48-f1a70e1e58fd',
 '930bbe40-ca56-42de-8ecc-eda38f96a607');
-- 2) Match the Drive tree: Jali Wall Tiles > (Cement Jali, Terracotta Jali)
update categories set parent_id=(select id from categories where slug='jali-wall-tiles')
 where slug='terracotta-jali';
commit;
