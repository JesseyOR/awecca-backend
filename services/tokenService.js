const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const TokenService = {
    // Generate random reset token (for password reset)
    generateResetToken: () => {
        return crypto.randomBytes(32).toString('hex');
    },
    
    // Generate random verification token (for email verification)
    generateVerificationToken: () => {
        return crypto.randomBytes(32).toString('hex');
    },
    
    // Generate JWT for authentication
    generateJWT: (userId, email, role) => {
        const payload = {
            id: userId,
            email: email,
            role: role
        };
        
        const options = {
            expiresIn: '7d'  // Token expires in 7 days
        };
        
        return jwt.sign(payload, process.env.JWT_SECRET, options);
    },
    
    // Verify JWT token
    verifyJWT: (token) => {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            return { valid: true, decoded };
        } catch (error) {
            return { valid: false, error: error.message };
        }
    },
    
    // Calculate token expiration (1 hour from now)
    getExpiration: () => {
        const date = new Date();
        date.setHours(date.getHours() + 1);
        return date.toISOString();
    }
};

module.exports = TokenService;