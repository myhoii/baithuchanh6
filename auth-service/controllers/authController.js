const authService = require('../services/authService');

class AuthController {
    // Xử lý API Login
    login(req, res) {
        const { userName, password } = req.body;

        if (!userName || !password) {
            return res.status(400).json({ message: 'Thiếu tham số userName hoặc password!' });
        }

        const token = authService.loginService(userName, password);

        if (!token) {
            return res.status(400).json({ message: 'Tài khoản hoặc mật khẩu không chính xác!' });
        }

        return res.json({
            message: 'Đăng nhập thành công!',
            accessToken: token
        });
    }

    // Xử lý API /auth
    verifyAuth(req, res) {
        return res.json({
            message: 'Xác thực Token thành công!',
            user: req.user
        });
    }

    // Xử lý API /hello (Bài 1)
    getHello(req, res) {
        return res.json({
            message: 'Hello World',
            loggedUser: req.user.UserName
        });
    }
}

module.exports = new AuthController();