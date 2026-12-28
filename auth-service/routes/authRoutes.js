const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const verifyTokenMiddleware = require('../middlewares/authMiddleware');

// Route Đăng nhập
router.post('/login', authController.login);

// Route Xác thực Token
router.get('/auth', verifyTokenMiddleware, authController.verifyAuth);

// Route Hello World có Middleware bảo vệ
router.get('/hello', verifyTokenMiddleware, authController.getHello);

module.exports = router;