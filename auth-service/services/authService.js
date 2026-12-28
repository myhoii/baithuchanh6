const jwt = require('jsonwebtoken');

const SECRET_KEY = 'KHOA_BAO_MAT_GIA_DINH';

// Giả lập database User
const users = [
    { IdUser: 1, UserName: 'admin', Password: 'MTIzNDU2' }
];

class AuthService {
    // Dịch vụ kiểm tra tài khoản và cấp JWT
    loginService(userName, password) {
        const user = users.find(u => u.UserName === userName && u.Password === password);
        if (!user) return null;

        return jwt.sign(
            { IdUser: user.IdUser, UserName: user.UserName },
            SECRET_KEY,
            { expiresIn: '1h' }
        );
    }

    // Dịch vụ giải mã và xác minh JWT
    verifyTokenService(token) {
        try {
            return jwt.verify(token, SECRET_KEY);
        } catch (err) {
            return null;
        }
    }
}

module.exports = new AuthService();