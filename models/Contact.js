const db = require('../config/database');

const Contact = {
    // Save contact message
    save: (messageData, callback) => {
        const { name, email, subject, message } = messageData;
        const sql = `INSERT INTO contact_messages (name, email, subject, message) 
                     VALUES (?, ?, ?, ?)`;
        db.run(sql, [name, email, subject || null, message], function(err) {
            if (err) return callback(err);
            callback(null, { id: this.lastID });
        });
    },
    
    // Get all messages (admin)
    getAll: (limit, offset, callback) => {
        const sql = `SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT ? OFFSET ?`;
        db.all(sql, [limit, offset], (err, rows) => {
            callback(err, rows);
        });
    },
    
    // Get single message (admin)
    getById: (id, callback) => {
        const sql = `SELECT * FROM contact_messages WHERE id = ?`;
        db.get(sql, [id], (err, row) => {
            callback(err, row);
        });
    },
    
    // Mark as read (admin)
    markAsRead: (id, callback) => {
        const sql = `UPDATE contact_messages SET is_read = 1 WHERE id = ?`;
        db.run(sql, [id], function(err) {
            callback(err, { changes: this.changes });
        });
    },
    
    // Delete message (admin)
    delete: (id, callback) => {
        const sql = `DELETE FROM contact_messages WHERE id = ?`;
        db.run(sql, [id], function(err) {
            callback(err, { changes: this.changes });
        });
    },
    
    // Get unread count (admin)
    getUnreadCount: (callback) => {
        const sql = `SELECT COUNT(*) as count FROM contact_messages WHERE is_read = 0`;
        db.get(sql, [], (err, row) => {
            callback(err, row ? row.count : 0);
        });
    }
};

module.exports = Contact;