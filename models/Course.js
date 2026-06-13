const db = require('../config/database');

const Course = {
    // Get all courses with pagination
    findAll: (limit, offset, category, callback) => {
        let sql = `SELECT id, title, slug, description, image, category, duration, 
                          (SELECT COUNT(*) FROM lessons WHERE course_id = courses.id) as lesson_count
                   FROM courses`;
        const params = [];
        
        if (category && category !== 'all') {
            sql += ` WHERE category = ?`;
            params.push(category);
        }
        
        sql += ` ORDER BY id DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);
        
        db.all(sql, params, (err, rows) => {
            callback(err, rows);
        });
    },
    
    // Get single course by ID with lessons
    findById: (id, callback) => {
        const courseSql = `SELECT * FROM courses WHERE id = ?`;
        
        db.get(courseSql, [id], (err, course) => {
            if (err) return callback(err);
            if (!course) return callback(null, null);
            
            const lessonsSql = `SELECT id, title, content, video_url, lesson_order 
                                FROM lessons WHERE course_id = ? ORDER BY lesson_order`;
            
            db.all(lessonsSql, [id], (err, lessons) => {
                if (err) return callback(err);
                course.lessons = lessons || [];
                callback(null, course);
            });
        });
    },
    
    // Get course by slug
    findBySlug: (slug, callback) => {
        const sql = `SELECT * FROM courses WHERE slug = ?`;
        db.get(sql, [slug], (err, row) => {
            callback(err, row);
        });
    },
    
    // Create new course (admin)
    create: (courseData, callback) => {
        const { title, slug, description, image, category, duration } = courseData;
        const sql = `INSERT INTO courses (title, slug, description, image, category, duration) 
                     VALUES (?, ?, ?, ?, ?, ?)`;
        
        db.run(sql, [title, slug, description, image, category, duration], function(err) {
            if (err) return callback(err);
            callback(null, { id: this.lastID, title, slug });
        });
    },
    
    // Update course (admin)
    update: (id, updates, callback) => {
        const fields = [];
        const values = [];
        
        if (updates.title) {
            fields.push('title = ?');
            values.push(updates.title);
        }
        if (updates.description) {
            fields.push('description = ?');
            values.push(updates.description);
        }
        if (updates.image) {
            fields.push('image = ?');
            values.push(updates.image);
        }
        if (updates.category) {
            fields.push('category = ?');
            values.push(updates.category);
        }
        if (updates.duration) {
            fields.push('duration = ?');
            values.push(updates.duration);
        }
        
        if (fields.length === 0) return callback(null, { message: 'No fields to update' });
        
        values.push(id);
        const sql = `UPDATE courses SET ${fields.join(', ')} WHERE id = ?`;
        
        db.run(sql, values, function(err) {
            callback(err, { changes: this.changes });
        });
    },
    
    // Delete course (admin)
    delete: (id, callback) => {
        const sql = `DELETE FROM courses WHERE id = ?`;
        db.run(sql, [id], function(err) {
            callback(err, { changes: this.changes });
        });
    },
    
    // Search courses
    search: (query, callback) => {
        const sql = `SELECT id, title, slug, description, image, category 
                     FROM courses WHERE title LIKE ? OR description LIKE ? 
                     LIMIT 20`;
        const searchTerm = `%${query}%`;
        db.all(sql, [searchTerm, searchTerm], (err, rows) => {
            callback(err, rows);
        });
    },
    
    // Get course categories
    getCategories: (callback) => {
        const sql = `SELECT DISTINCT category FROM courses WHERE category IS NOT NULL`;
        db.all(sql, [], (err, rows) => {
            callback(err, rows.map(r => r.category));
        });
    }
};

module.exports = Course;