-- Seed data for Loop of Love. Run after schema.sql.
-- The admin password is set by the server on first start (from .env), so no hash is stored here.
USE loop_of_love;

DELETE FROM order_items;
DELETE FROM orders;
DELETE FROM products;
DELETE FROM categories;

INSERT INTO categories (id, slug, label) VALUES
  (1, 'cardigans', 'Cardigans'),
  (2, 'bags', 'Bags'),
  (3, 'flowers', 'Flowers'),
  (4, 'keychains', 'Key Chains');

INSERT INTO products (category_id, name, description, price, emoji, image_url, background) VALUES
  (1, 'Oat Chunky Cardigan', 'Oversized chunky crochet cardigan with wooden buttons. Warm and cozy.', 89.00, '🧥', 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=800&q=80', '#dbeeff'),
  (1, 'Lavender Button Cardigan', 'Lightweight crochet cardigan, ideal for spring evenings.', 76.00, '🧶', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80', '#d8f0e2'),
  (1, 'Forest Granny Cardigan', 'Classic granny-square crochet cardigan in soft green and blue tones.', 95.00, '🌲', 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80', '#cfe6f7'),
  (2, 'Sunset Market Tote', 'Roomy crochet tote with leather handles.', 38.00, '👜', 'https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=800&q=80', '#d8f0e2'),
  (2, 'Mint Crossbody Bag', 'Small crochet crossbody with a magnetic clasp for everyday errands.', 32.50, '👛', 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80', '#dbeeff'),
  (2, 'Shell Stitch Clutch', 'Shell-stitch crochet clutch with a soft satin lining.', 27.00, '🧺', 'https://images.unsplash.com/photo-1614179689702-355944cd0918?auto=format&fit=crop&w=800&q=80', '#cfe6f7'),
  (3, 'Crochet Daisy Bouquet', 'A bundle of five crochet daisies with a rustic wire stem.', 18.00, '🌼', 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80', '#e2f5ea'),
  (3, 'Blue Crochet Rose', 'Single hand-crocheted rose that never wilts.', 12.50, '🌹', 'https://images.unsplash.com/photo-1487530811176-3780de880c2d?auto=format&fit=crop&w=800&q=80', '#dbeeff'),
  (3, 'Sunflower Bloom', 'Cheerful crochet sunflower, great as a gift or room decor.', 14.00, '🌻', 'https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=800&q=80', '#e2f5ea'),
  (4, 'Wool Ball Key Chain', 'Tiny crochet wool-ball key chain with a sturdy metal ring.', 7.50, '🧶', 'https://images.unsplash.com/photo-1584346133934-a3afd2a33c4c?auto=format&fit=crop&w=800&q=80', '#cfe6f7'),
  (4, 'Heart Key Charm', 'Soft crochet heart charm for keys or bags.', 8.00, '💙', 'https://images.unsplash.com/photo-1611085583191-a3b181a88401?auto=format&fit=crop&w=800&q=80', '#d8f0e2'),
  (4, 'Cactus Key Chain', 'Cute crochet cactus key chain in fresh green.', 9.00, '🌵', 'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=800&q=80', '#dbeeff');