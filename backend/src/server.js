require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", async (_req, res) => {
  try { await pool.query("SELECT 1"); res.json({status:"ok",service:"terranest-api"}); }
  catch { res.status(503).json({status:"error",database:"unavailable"}); }
});

app.get("/api/products", async (req, res) => {
  try {
    const {q="",category="",sort="featured"} = req.query;
    const where=[], values=[];
    if (q.trim()) { where.push("(name LIKE ? OR description LIKE ?)"); values.push(`%${q.trim()}%`,`%${q.trim()}%`); }
    if (category.trim() && category !== "All") { where.push("category = ?"); values.push(category.trim()); }
    const order = {featured:"id ASC",price_asc:"price ASC",price_desc:"price DESC",name:"name ASC"}[sort] || "id ASC";
    const [rows] = await pool.execute(
      `SELECT id,name,category,description,price,image_url FROM products ${where.length?"WHERE "+where.join(" AND "):""} ORDER BY ${order}`, values
    );
    res.json(rows);
  } catch(e) { console.error(e); res.status(500).json({error:"Unable to load products"}); }
});

app.get("/api/products/:id", async (req,res) => {
  try {
    const [rows] = await pool.execute("SELECT id,name,category,description,price,image_url FROM products WHERE id=?", [Number(req.params.id)]);
    if (!rows.length) return res.status(404).json({error:"Product not found"});
    res.json(rows[0]);
  } catch(e) { console.error(e); res.status(500).json({error:"Unable to load product"}); }
});

app.post("/api/orders", async (req,res) => {
  const {customerName,email,address,items}=req.body||{};
  if (!customerName?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email||"") ||
      !address?.trim() || !Array.isArray(items) || !items.length || items.length>30)
    return res.status(400).json({error:"Enter valid contact details and cart items."});
  const normalized=[];
  for (const item of items) {
    const id=Number(item.id), quantity=Number(item.quantity);
    if (!Number.isInteger(id)||!Number.isInteger(quantity)||quantity<1||quantity>10)
      return res.status(400).json({error:"Invalid product or quantity."});
    normalized.push({id,quantity});
  }
  const c=await pool.getConnection();
  try {
    await c.beginTransaction();
    const ids=[...new Set(normalized.map(x=>x.id))], marks=ids.map(()=>"?").join(",");
    const [products]=await c.query(`SELECT id,name,price FROM products WHERE id IN (${marks})`,ids);
    if(products.length!==ids.length){await c.rollback();return res.status(400).json({error:"Product unavailable"});}
    const map=new Map(products.map(p=>[p.id,p]));
    const lines=normalized.map(x=>({...map.get(x.id),quantity:x.quantity}));
    const total=Number(lines.reduce((s,x)=>s+Number(x.price)*x.quantity,0).toFixed(2));
    const [result]=await c.execute("INSERT INTO orders(customer_name,email,address,total) VALUES(?,?,?,?)",
      [customerName.trim(),email.trim(),address.trim(),total]);
    for(const x of lines) await c.execute(
      "INSERT INTO order_items(order_id,product_id,product_name,quantity,unit_price) VALUES(?,?,?,?,?)",
      [result.insertId,x.id,x.name,x.quantity,x.price]);
    await c.commit();
    res.status(201).json({orderId:result.insertId,total,status:"PLACED"});
  } catch(e) { await c.rollback(); console.error(e); res.status(500).json({error:"Unable to place order"}); }
  finally { c.release(); }
});

app.get("/api/orders/:id", async (req,res) => {
  try {
    const [orders]=await pool.execute("SELECT id,customer_name,total,status,created_at FROM orders WHERE id=?",[Number(req.params.id)]);
    if(!orders.length)return res.status(404).json({error:"Order not found"});
    const [items]=await pool.execute("SELECT product_name,quantity,unit_price FROM order_items WHERE order_id=?",[Number(req.params.id)]);
    res.json({...orders[0],items});
  } catch(e) { console.error(e); res.status(500).json({error:"Unable to load order"}); }
});

const port=Number(process.env.PORT||3000);
app.listen(port,"0.0.0.0",()=>console.log(`TerraNest Express API listening on ${port}`));
