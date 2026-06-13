const db = require('../config/database');

const Enrollment = {
    // Enroll user in course
    create: (userId, courseId, callback) => {
        const sql = `INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)`;
        db.run(sql, [userId, courseId], function(err) {
            if (err) return callback(err);
            callback(null, { id: this.lastID, user_id: userId, course_id: courseId });
        });
    },
    
    // Check if user is enrolled
    isEnrolled: (userId, courseId, callback) => {
        const sql = `SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?`;
        db.get(sql, [userId, courseId], (err, row) => {
            callback(err, !!row);
        });
    },
    
    // Get user's enrolled courses with progress
    getUserCourses: (userId, callback) => {
        const sql = `
            SELECT c.id, c.title, c.slug, c.description, c.image, c.category,
                   e.enrolled_at, e.completed_at,
                   (SELECT COUNT(*) FROM progress WHERE user_id = ? AND course_id = c.id) as completed_lessons,
                   (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) as total_lessons
            FROM enrollments e
            JOIN courses c ON e.course_id = c.id
            WHERE e.user_id = ?
            ORDER BY e.enrolled_at DESC
        `;
        db.all(sql, [userId, userId], (err, rows) => {
            if (err) return callback(err);
            
            // Calculate progress percentage
            const courses = rows.map(row => ({
                ...row,
                progress: row.total_lessons > 0 ? Math.round((row.completed_lessons / row.total_lessons) * 100) : 0
            }));
            callback(null, courses);
        });
    },
    
    // Mark course as completed
    complete: (userId, courseId, callback) => {
        const sql = `UPDATE enrollments SET completed_at = CURRENT_TIMESTAMP 
                     WHERE user_id = ? AND course_id = ? AND completed_at IS NULL`;
        db.run(sql, [userId, courseId], function(err) {
            callback(err, { changes: this.changes });
        });
    },
    
    // Get enrollment count for a course
    getEnrollmentCount: (courseId, callback) => {
        const sql = `SELECT COUNT(*) as count FROM enrollments WHERE course_id = ?`;
        db.get(sql, [courseId], (err, row) => {
            callback(err, row ? row.count : 0);
        });
    }
};

module.exports = Enrollment;