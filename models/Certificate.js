const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const Certificate = {
    generateNumber: () => {
        return `AWeCCA-${Date.now()}-${uuidv4().substring(0, 8).toUpperCase()}`;
    },
    
    create: (userId, courseId, callback) => {
        const certNumber = Certificate.generateNumber();
        const sql = `INSERT INTO certificates (user_id, course_id, certificate_number) 
                     VALUES (?, ?, ?)`;
        db.run(sql, [userId, courseId, certNumber], function(err) {
            if (err) return callback(err);
            callback(null, { id: this.lastID, certificate_number: certNumber });
        });
    },
    
    findById: (id, callback) => {
        const sql = `
            SELECT c.*, u.name as user_name, u.email, co.title as course_title
            FROM certificates c
            JOIN users u ON c.user_id = u.id
            JOIN courses co ON c.course_id = co.id
            WHERE c.id = ?
        `;
        db.get(sql, [id], (err, row) => {
            callback(err, row);
        });
    },
    
    findByNumber: (certNumber, callback) => {
        const sql = `
            SELECT c.*, u.name as user_name, u.email, co.title as course_title
            FROM certificates c
            JOIN users u ON c.user_id = u.id
            JOIN courses co ON c.course_id = co.id
            WHERE c.certificate_number = ?
        `;
        db.get(sql, [certNumber], (err, row) => {
            callback(err, row);
        });
    },
    
    getUserCertificates: (userId, callback) => {
        const sql = `
            SELECT c.*, co.title as course_title
            FROM certificates c
            JOIN courses co ON c.course_id = co.id
            WHERE c.user_id = ?
            ORDER BY c.issued_at DESC
        `;
        db.all(sql, [userId], (err, rows) => {
            callback(err, rows);
        });
    },
    
    hasCertificate: (userId, courseId, callback) => {
        const sql = `SELECT * FROM certificates WHERE user_id = ? AND course_id = ?`;
        db.get(sql, [userId, courseId], (err, row) => {
            callback(err, !!row);
        });
    },
    
    incrementDownload: (certId, callback) => {
        const sql = `UPDATE certificates SET download_count = download_count + 1 WHERE id = ?`;
        db.run(sql, [certId], function(err) {
            callback(err, { changes: this.changes });
        });
    }
};

module.exports = Certificate;