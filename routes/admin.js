const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Course = require('../models/Course');
const Contact = require('../models/Contact');
const Newsletter = require('../models/Newsletter');
const { authMiddleware } = require('../middleware/auth');
const adminMiddleware = require('../middleware/admin');
const { validate, checkValidation } = require('../middleware/validation');

// Apply admin middleware to all routes in this file
router.use(authMiddleware);
router.use(adminMiddleware);

// ========== USER MANAGEMENT ==========
// GET /api/admin/users
router.get('/users', (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    
    User.findAll(limit, offset, (err, users) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to fetch users' });
        }
        
        User.count((countErr, total) => {
            res.json({
                success: true,
                users,
                pagination: { page, limit, total, pages: Math.ceil(total / limit) }
            });
        });
    });
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', (req, res) => {
    User.delete(req.params.id, (err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to delete user' });
        }
        res.json({ success: true, message: 'User deleted successfully' });
    });
});

// ========== COURSE MANAGEMENT ==========
// POST /api/admin/courses
router.post('/courses', validate.createCourse, checkValidation, (req, res) => {
    Course.create(req.body, (err, course) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to create course' });
        }
        res.json({ success: true, message: 'Course created successfully', course });
    });
});

// PUT /api/admin/courses/:id
router.put('/courses/:id', (req, res) => {
    Course.update(req.params.id, req.body, (err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to update course' });
        }
        res.json({ success: true, message: 'Course updated successfully' });
    });
});

// DELETE /api/admin/courses/:id
router.delete('/courses/:id', (req, res) => {
    Course.delete(req.params.id, (err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to delete course' });
        }
        res.json({ success: true, message: 'Course deleted successfully' });
    });
});

// ========== CONTACT MESSAGES ==========
// GET /api/admin/contacts
router.get('/contacts', (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    
    Contact.getAll(limit, offset, (err, messages) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to fetch messages' });
        }
        
        Contact.getUnreadCount((countErr, unreadCount) => {
            res.json({ success: true, messages, unread_count: unreadCount });
        });
    });
});

// PUT /api/admin/contacts/:id/read
router.put('/contacts/:id/read', (req, res) => {
    Contact.markAsRead(req.params.id, (err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to mark as read' });
        }
        res.json({ success: true, message: 'Message marked as read' });
    });
});

// DELETE /api/admin/contacts/:id
router.delete('/contacts/:id', (req, res) => {
    Contact.delete(req.params.id, (err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to delete message' });
        }
        res.json({ success: true, message: 'Message deleted successfully' });
    });
});

// ========== NEWSLETTER ==========
// GET /api/admin/newsletter
router.get('/newsletter', (req, res) => {
    Newsletter.getAllActive((err, subscribers) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to fetch subscribers' });
        }
        res.json({ success: true, subscribers, count: subscribers.length });
    });
});

// GET /api/admin/newsletter/export
router.get('/newsletter/export', (req, res) => {
    Newsletter.getAllActive((err, subscribers) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to export' });
        }
        
        let csv = 'Email,Subscribed Date\n';
        subscribers.forEach(sub => {
            csv += `${sub.email},${sub.subscribed_at}\n`;
        });
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=newsletter_subscribers.csv');
        res.send(csv);
    });
});

// ========== STATISTICS ==========
// GET /api/admin/stats
router.get('/stats', (req, res) => {
    const db = require('../config/database');
    
    const queries = {
        total_users: 'SELECT COUNT(*) as count FROM users',
        total_courses: 'SELECT COUNT(*) as count FROM courses',
        total_enrollments: 'SELECT COUNT(*) as count FROM enrollments',
        total_certificates: 'SELECT COUNT(*) as count FROM certificates',
        total_contacts: 'SELECT COUNT(*) as count FROM contact_messages',
        unread_contacts: 'SELECT COUNT(*) as count FROM contact_messages WHERE is_read = 0',
        newsletter_count: 'SELECT COUNT(*) as count FROM newsletter WHERE is_active = 1'
    };
    
    const results = {};
    let completed = 0;
    const total = Object.keys(queries).length;
    
    for (const [key, sql] of Object.entries(queries)) {
        db.get(sql, [], (err, row) => {
            results[key] = row ? row.count : 0;
            completed++;
            
            if (completed === total) {
                res.json({ success: true, stats: results });
            }
        });
    }
});

module.exports = router;