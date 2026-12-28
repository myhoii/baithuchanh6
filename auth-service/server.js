const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cors());

// Tích hợp các dịch vụ routing
app.use('/', authRoutes);

app.listen(PORT, () => {
    console.log(`Dịch vụ SOA đang chạy tại: http://localhost:${PORT}`);
});