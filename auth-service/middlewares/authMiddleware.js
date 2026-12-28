const authService = require('../services/authService');

const verifyTokenMiddleware = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Lỗi SOA: Chưa cung cấp Token truy cập!' });
    }

    const decoded = authService.verifyTokenService(token);

    if (!decoded) {
        return res.status(403).json({ message: 'Lỗi SOA: Token không hợp lệ hoặc đã hết hạn!' });
    }

    req.user = decoded;
    next(); // Cho phép request đi tiếp vào Controller
};

module.exports = verifyTokenMiddleware;