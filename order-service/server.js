const express = require('express');
const cors = require('cors');
const path = require('path');
const { init } = require('./db');
const c = require('./controllers');

const AUTH_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3000';
const PORT = Number(process.env.PORT) || 3002;

// Xác thực qua service của bài 2
async function auth(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization) return res.status(401).json({ message: 'Chưa cung cấp token' });
  try {
    const r = await fetch(`${AUTH_URL}/auth`, { headers: { authorization } });
    if (!r.ok) return res.status(401).json({ message: 'Token không hợp lệ hoặc đã hết hạn' });
  } catch {
    return res.status(502).json({ message: 'Không kết nối được service xác thực' });
  }
  next();
}

const app = express();
app.use(cors(), express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(['/orders', '/order_items'], auth);

app.route('/orders').get(c.listOrders).post(c.createOrder);
app.route('/orders/:id').get(c.getOrder).put(c.updateOrder).delete(c.deleteOrder);
app.route('/order_items').get(c.listItems).post(c.createItem);
app.route('/order_items/:id').get(c.getItem).put(c.updateItem).delete(c.deleteItem);

app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Lỗi máy chủ' });
});

init()
  .then(() => app.listen(PORT, () => console.log(`Order Service: http://localhost:${PORT}`)))
  .catch((e) => { console.error('Không kết nối được MySQL:', e.message); process.exit(1); });
