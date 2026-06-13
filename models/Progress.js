const db = require('../config/database');

const Progress = {
    // Mark lesson as complete
    completeLesson: (userId, courseId, lessonId, callback) => {
        const sql = `INSERT OR IGNORE INTO progress (user_id, course_id, lesson_id) 
                     VALUES (?, ?, ?)`;
        db.run(sql, [userId, courseId, lessonId], function(err) {
            callback(err, { completed: this.changes > 0 });
        });
    },
    
    // Get user's completed lessons for a course
    getCompletedLessons: (userId, courseId, callback) => {
        const sql = `SELECT lesson_id FROM progress WHERE user_id = ? AND course_id = ?`;
        db.all(sql, [userId, courseId], (err, rows) => {
            callback(err, rows.map(r => r.lesson_id));
        });
    },
    
    // Get course progress percentage
    getProgress: (userId, courseId, callback) => {
        const sql = `
            SELECT 
                (SELECT COUNT(*) FROM progress WHERE user_id = ? AND course_id = ?) as completed,
                (SELECT COUNT(*) FROM lessons WHERE course_id = ?) as total
        `;
        db.get(sql, [userId, courseId, courseId], (err, row) => {
            if (err) return callback(err);
            const percent = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
            callback(null, { completed: row.completed, total: row.total, percent });
        });
    },
    
    // Check if lesson is completed
    isLessonCompleted: (userId, courseId, lessonId, callback) => {
        const sql = `SELECT * FROM progress WHERE user_id = ? AND course_id = ? AND lesson_id = ?`;
        db.get(sql, [userId, courseId, lessonId], (err, row) => {
            callback(err, !!row);
        });
    }
};

module.exports = Progress;