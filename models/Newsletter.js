const db = require('../config/database');

const Newsletter = {
    // Subscribe email
    subscribe: (email, callback) => {
        const sql = `INSERT OR REPLACE INTO newsletter (email, is_active) VALUES (?, 1)`;
        db.run(sql, [email], function(err) {
            if (err) return callback(err);
            callback(null, { subscribed: true });
        });
    },
    
    // Unsubscribe email
    unsubscribe: (email, callback) => {
        const sql = `UPDATE newsletter SET is_active = 0 WHERE email = ?`;
        db.run(sql, [email], function(err) {
            callback(err, { unsubscribed: this.changes > 0 });
        });
    },
    
    // Check if email is subscribed
    isSubscribed: (email, callback) => {
        const sql = `SELECT * FROM newsletter WHERE email = ? AND is_active = 1`;
        db.get(sql, [email], (err, row) => {
            callback(err, !!row);
        });
    },
    
    // Get all active subscribers (admin)
    getAllActive: (callback) => {
        const sql = `SELECT email, subscribed_at FROM newsletter WHERE is_active = 1 ORDER BY subscribed_at DESC`;
        db.all(sql, [], (err, rows) => {
            callback(err, rows);
        });
    },
    
    // Get subscriber count
    getCount: (callback) => {
        const sql = `SELECT COUNT(*) as count FROM newsletter WHERE is_active = 1`;
        db.get(sql, [], (err, row) => {
            callback(err, row ? row.count : 0);
        });
    }
};

module.exports = Newsletter;