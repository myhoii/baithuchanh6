const { pool } = require('./db');
const PRODUCT_URL = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3001';

// Trả về camelCase vì service báo cáo (bài 5) đọc totalAmount, productId, totalPrice
const ORDER = `SELECT id, customer_name customerName, customer_email customerEmail,
  total_amount totalAmount, status, created_at createdAt, updated_at updatedAt FROM orders`;
const ITEM = `SELECT id, order_id orderId, product_id productId, product_name productName,
  quantity, unit_price unitPrice, total_price totalPrice FROM order_items`;

const fail = (status, message) => Object.assign(new Error(message), { status });
const positiveInt = (v) => Number.isInteger(v) && v > 0;

async function one(sql, id, label) {
  const [rows] = await pool.query(`${sql} WHERE id = ?`, [id]);
  if (!rows[0]) throw fail(404, `Không tìm thấy ${label} có ID ${id}`);
  return rows[0];
}

async function checkStock(productId, quantity) {
  if (!positiveInt(productId) || !positiveInt(quantity))
    throw fail(400, 'product_id và quantity phải là số nguyên dương');
  const res = await fetch(`${PRODUCT_URL}/products/${productId}`).catch(() => {
    throw fail(502, 'Không kết nối được service sản phẩm');
  });
  if (res.status === 404) throw fail(404, `Sản phẩm ${productId} không tồn tại`);
  if (!res.ok) throw fail(502, 'Service sản phẩm trả về lỗi');
  const product = await res.json();
  if (quantity > product.quantity)
    throw fail(400, `"${product.name}" chỉ còn ${product.quantity} sản phẩm`);
  return product;
}

async function pendingOrder(id) {
  const order = await one(ORDER, id, 'đơn hàng');
  if (order.status !== 'pending') throw fail(400, 'Chỉ được thay đổi đơn hàng đang pending');
  return order;
}

const recalc = (orderId) => pool.query(
  `UPDATE orders SET total_amount =
     (SELECT COALESCE(SUM(total_price), 0) FROM order_items WHERE order_id = ?)
   WHERE id = ?`, [orderId, orderId]);

exports.listOrders = async (req, res) => {
  const [rows] = await pool.query(`${ORDER} ORDER BY id DESC`);
  res.json(rows);
};
exports.getOrder = async (req, res) => {
  const order = await one(ORDER, req.params.id, 'đơn hàng');
  const [items] = await pool.query(`${ITEM} WHERE order_id = ?`, [order.id]);
  res.json({ ...order, items });
};
exports.createOrder = async (req, res) => {
  const { customer_name, customer_email, items = [] } = req.body || {};
  if (!customer_name?.trim() || !/^\S+@\S+\.\S+$/.test(customer_email || ''))
    throw fail(400, 'Cần customer_name và customer_email hợp lệ');
  if (!Array.isArray(items)) throw fail(400, 'items phải là mảng');
  // Kiểm tra tồn kho trước khi tạo; mặt hàng được thêm qua POST /order_items
  for (const i of items) await checkStock(i?.product_id, i?.quantity);
  const [r] = await pool.query(
    'INSERT INTO orders (customer_name, customer_email) VALUES (?, ?)',
    [customer_name.trim(), customer_email]);
  res.status(201).json(await one(ORDER, r.insertId, 'đơn hàng'));
};
exports.updateOrder = async (req, res) => {
  const { status } = req.body || {};
  if (!['pending', 'completed', 'cancelled'].includes(status))
    throw fail(400, 'status phải là pending, completed hoặc cancelled');
  const order = await pendingOrder(req.params.id);
  await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, order.id]);
  res.json(await one(ORDER, order.id, 'đơn hàng'));
};
exports.deleteOrder = async (req, res) => {
  const order = await one(ORDER, req.params.id, 'đơn hàng');
  await pool.query('DELETE FROM orders WHERE id = ?', [order.id]);
  res.json({ message: 'Đã xóa đơn hàng' });
};

exports.listItems = async (req, res) => {
  const [rows] = await pool.query(ITEM);
  res.json(rows);
};
exports.getItem = async (req, res) => res.json(await one(ITEM, req.params.id, 'mặt hàng'));
exports.createItem = async (req, res) => {
  const { order_id, product_id, quantity } = req.body || {};
  const order = await pendingOrder(order_id ?? 0);
  const p = await checkStock(product_id, quantity);
  // Giá lấy từ service sản phẩm, không tin giá do client gửi lên
  const [r] = await pool.query(
    `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, total_price)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [order.id, product_id, p.name, quantity, p.price, (Number(p.price) * quantity).toFixed(2)]);
  await recalc(order.id);
  res.status(201).json(await one(ITEM, r.insertId, 'mặt hàng'));
};
exports.updateItem = async (req, res) => {
  const item = await one(ITEM, req.params.id, 'mặt hàng');
  await pendingOrder(item.orderId);
  const { quantity } = req.body || {};
  await checkStock(item.productId, quantity);
  await pool.query('UPDATE order_items SET quantity = ?, total_price = unit_price * ? WHERE id = ?',
    [quantity, quantity, item.id]);
  await recalc(item.orderId);
  res.json(await one(ITEM, item.id, 'mặt hàng'));
};
exports.deleteItem = async (req, res) => {
  const item = await one(ITEM, req.params.id, 'mặt hàng');
  await pendingOrder(item.orderId);
  await pool.query('DELETE FROM order_items WHERE id = ?', [item.id]);
  await recalc(item.orderId);
  res.json({ message: 'Đã xóa mặt hàng' });
};
