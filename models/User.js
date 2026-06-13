const db = require('../config/database');
const bcrypt = require('bcrypt');

const User = {
    // Create new user
    create: (userData, callback) => {
        const { name, email, password, role = 'student' } = userData;
        
        bcrypt.hash(password, 10, (err, hash) => {
            if (err) {
                console.error('Hash error:', err);
                return callback(err);
            }
            
            const sql = `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)`;
            db.run(sql, [name, email, hash, role], function(err) {
                if (err) {
                    console.error('Insert error:', err);
                    return callback(err);
                }
                callback(null, { id: this.lastID, name, email, role });
            });
        });
    },
    
    // Find user by email
    findByEmail: (email, callback) => {
        const sql = `SELECT * FROM users WHERE email = ?`;
        db.get(sql, [email], (err, row) => {
            callback(err, row);
        });
    },
    
    // Find user by ID
    findById: (id, callback) => {
        const sql = `SELECT id, name, email, role, is_verified, created_at FROM users WHERE id = ?`;
        db.get(sql, [id], (err, row) => {
            callback(err, row);
        });
    },
    
    // Verify user email
    verifyEmail: (email, callback) => {
        const sql = `UPDATE users SET is_verified = 1 WHERE email = ?`;
        db.run(sql, [email], function(err) {
            if (err) {
                console.error('Verify email error:', err);
                return callback(err);
            }
            console.log('✅ User verified in database:', email);
            callback(null);
        });
    },
    
    // Update password
    updatePassword: (email, newPassword, callback) => {
        bcrypt.hash(newPassword, 10, (err, hash) => {
            if (err) {
                console.error('Hash error:', err);
                return callback(err);
            }
            const sql = `UPDATE users SET password_hash = ? WHERE email = ?`;
            db.run(sql, [hash, email], function(err) {
                if (err) {
                    console.error('Update password error:', err);
                    return callback(err);
                }
                console.log('✅ Password updated for:', email);
                callback(null);
            });
        });
    }
};

module.exports = User;