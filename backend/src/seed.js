require("dotenv").config();
const pool = require("./db");
const products = [
  [1, 'SummitSip Insulated Bottle', 'Hydration', 'Double-wall stainless bottle for day hikes.', 24.99, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=900'],
  [2, 'TrailGlow Lantern', 'Lighting', 'Rechargeable warm LED lantern for campsites.', 32.5, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900'],
  [3, 'CloudRest Camp Pillow', 'Sleep', 'Compact inflatable pillow with a soft cover.', 18.0, 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900'],
  [4, 'PineFold Picnic Blanket', 'Camp Living', 'Water-resistant blanket that folds into its own pouch.', 29.0, 'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?w=900'],
  [5, 'RidgeLine Daypack', 'Packs', 'Lightweight 18L pack with padded shoulder straps.', 54.0, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900'],
  [6, 'EmberMate Travel Mug', 'Hydration', 'Leak-resistant mug for coffee on the move.', 21.5, 'https://images.unsplash.com/photo-1514228742587-6b1558f7e5c8?w=900'],
  [7, 'Northstar Headlamp', 'Lighting', 'Hands-free LED headlamp with adjustable brightness.', 26.0, 'https://images.unsplash.com/photo-1500534623283-312aade485b7?w=900'],
  [8, 'DriftDry Quick-Dry Towel', 'Camp Living', 'Fast-drying microfibre towel in a compact pouch.', 16.99, 'https://images.unsplash.com/photo-1600369671236-e74521d4b6ad?w=900'],
  [9, 'CedarTrail Cook Set', 'Cooking', 'Nestable two-piece camp cookware set.', 42.0, 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=900'],
  [10, 'MossPeak Hammock', 'Camp Living', 'Packable hammock for relaxed outdoor breaks.', 39.99, 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=900'],
  [11, 'WildPath First Aid Kit', 'Safety', 'Compact everyday first aid kit for travel.', 19.5, 'https://images.unsplash.com/photo-1603398938378-e54eab446dde?w=900'],
  [12, 'StoneRiver Trekking Poles', 'Packs', 'Adjustable aluminium poles for trail support.', 47.0, 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=900'],
  [13, 'DawnChaser Coffee Press', 'Cooking', 'Small travel press for fresh coffee outdoors.', 27.5, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900'],
  [14, 'BreezeShell Rain Jacket', 'Apparel', 'Packable shell for changeable weather.', 68.0, 'https://images.unsplash.com/photo-1544923246-77307dd654cb?w=900'],
  [15, 'TopoTidy Gear Organizer', 'Packs', 'Keeps small essentials sorted in your pack.', 14.0, 'https://images.unsplash.com/photo-1491637639811-60e2756cc1c7?w=900'],
  [16, 'BlueHour Enamel Set', 'Cooking', 'Two enamel cups for camp mornings.', 22.0, 'https://images.unsplash.com/photo-1516714435131-44d6b64dc6a5?w=900'],
  [17, 'EverRest Compact Mat', 'Sleep', 'Lightweight roll mat for simple overnight trips.', 59.0, 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=900'],
];
async function seed() {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    await c.query(`CREATE TABLE IF NOT EXISTS products (
      id INT PRIMARY KEY, name VARCHAR(120) NOT NULL, category VARCHAR(60) NOT NULL,
      description TEXT NOT NULL, price DECIMAL(10,2) NOT NULL, image_url VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);
    await c.query(`CREATE TABLE IF NOT EXISTS orders (
      id BIGINT AUTO_INCREMENT PRIMARY KEY, customer_name VARCHAR(120) NOT NULL,
      email VARCHAR(190) NOT NULL, address VARCHAR(255) NOT NULL,
      total DECIMAL(10,2) NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'PLACED',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);
    await c.query(`CREATE TABLE IF NOT EXISTS order_items (
      id BIGINT AUTO_INCREMENT PRIMARY KEY, order_id BIGINT NOT NULL, product_id INT NOT NULL,
      product_name VARCHAR(120) NOT NULL, quantity INT NOT NULL, unit_price DECIMAL(10,2) NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )`);
    for (const p of products) {
      await c.execute(`INSERT INTO products (id,name,category,description,price,image_url)
        VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),category=VALUES(category),
        description=VALUES(description),price=VALUES(price),image_url=VALUES(image_url)`, p);
    }
    await c.commit();
    console.log(`Seeded ${products.length} TerraNest products.`);
  } catch (e) { await c.rollback(); throw e; }
  finally { c.release(); await pool.end(); }
}
seed().catch(e => { console.error(e); process.exit(1); });
