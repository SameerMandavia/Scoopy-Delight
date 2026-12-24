-- Starting menu, same as the offline menu in frontend/src/data/flavours.js
INSERT INTO flavours
  (id, name, category, description, price, default_price, rating, reviews, bestseller, color, image, vegan, eggless, nut_free, sort_order)
VALUES
  ('vanilla-bean', 'Vanilla Bean', 'Classic', 'Madagascan vanilla bean in a silky, slow-churned custard base.', 99, 99, 4.7, 312, true, '#f6dfa4', '/images/vanilla-bean.svg', false, false, true, 1),
  ('strawberry-swirl', 'Strawberry Swirl', 'Fruity', 'Fresh strawberry ribbons folded through sweet cream.', 109, 109, 4.6, 268, true, '#ff8fb1', '/images/strawberry-swirl.svg', false, true, true, 2),
  ('chocolate-fudge', 'Chocolate Fudge', 'Chocolate', 'Dark cocoa ice cream with thick, gooey fudge swirls.', 119, 119, 4.8, 401, true, '#7b4a34', '/images/chocolate-fudge.svg', false, true, true, 3),
  ('mint-chip', 'Mint Chip', 'Classic', 'Cool mint cream studded with crunchy dark chocolate chips.', 109, 109, 4.4, 187, false, '#7fdcb5', '/images/mint-chip.svg', false, true, true, 4),
  ('mango-sorbet', 'Mango Sorbet', 'Fruity', 'Alphonso mango pulp, nothing else. Dairy-free and sunny.', 99, 99, 4.9, 455, true, '#ffc83d', '/images/mango-sorbet.svg', true, true, true, 5),
  ('blueberry-bliss', 'Blueberry Bliss', 'Fruity', 'Wild blueberry compote blended into tangy yoghurt cream.', 129, 129, 4.5, 143, false, '#8e7cf0', '/images/blueberry-bliss.svg', false, true, true, 6),
  ('pistachio-dream', 'Pistachio Dream', 'Nutty', 'Roasted pistachios ground fresh for a nutty, earthy scoop.', 139, 139, 4.6, 209, false, '#a8cf6b', '/images/pistachio-dream.svg', false, true, false, 7),
  ('butterscotch-crunch', 'Butterscotch Crunch', 'Nutty', 'Buttery caramel cream with crunchy praline brittle.', 119, 119, 4.5, 176, false, '#e8a24a', '/images/butterscotch-crunch.svg', false, false, false, 8),
  ('cookies-and-cream', 'Cookies & Cream', 'Chocolate', 'Chunks of chocolate sandwich cookies in vanilla cream.', 119, 119, 4.7, 338, true, '#8a8a9a', '/images/cookies-and-cream.svg', false, true, true, 9),
  ('salted-caramel', 'Salted Caramel', 'Classic', 'Burnt-sugar caramel with a pinch of sea salt.', 129, 129, 4.8, 372, true, '#c9803a', '/images/salted-caramel.svg', false, true, true, 10),
  ('coconut-cloud', 'Coconut Cloud', 'Classic', 'Tender coconut cream with toasted coconut flakes.', 109, 109, 4.3, 121, false, '#e9e0cf', '/images/coconut-cloud.svg', true, true, true, 11),
  ('black-currant', 'Black Currant', 'Fruity', 'Tart and jammy black currant with a purple swirl.', 119, 119, 4.4, 98, false, '#7a3b8f', '/images/black-currant.svg', false, true, true, 12),
  ('rose-kulfi', 'Rose Kulfi', 'Kulfi', 'Slow-simmered milk kulfi perfumed with rose petals.', 129, 129, 4.5, 154, false, '#f06292', '/images/rose-kulfi.svg', false, true, true, 13),
  ('kesar-pista-kulfi', 'Kesar Pista Kulfi', 'Kulfi', 'Saffron-infused kulfi loaded with chopped pistachios.', 139, 139, 4.7, 245, false, '#f2b632', '/images/kesar-pista-kulfi.svg', false, true, false, 14);
