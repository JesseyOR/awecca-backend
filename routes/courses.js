const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Progress = require('../models/Progress');
const { authMiddleware, optionalAuthMiddleware } = require('../middleware/auth');

// ========== GET ALL COURSES ==========
// GET /api/courses
router.get('/', optionalAuthMiddleware, (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const category = req.query.category || 'all';
    const offset = (page - 1) * limit;
    
    Course.findAll(limit, offset, category, (err, courses) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to fetch courses' });
        }
        
        Course.count((countErr, total) => {
            res.json({
                success: true,
                courses,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            });
        });
    });
});

// ========== GET COURSE BY ID ==========
// GET /api/courses/:id
router.get('/:id', optionalAuthMiddleware, (req, res) => {
    const courseId = req.params.id;
    
    Course.findById(courseId, (err, course) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to fetch course' });
        }
        
        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }
        
        // Check if user is enrolled (if authenticated)
        let isEnrolled = false;
        let progress = null;
        
        if (req.user) {
            Enrollment.isEnrolled(req.user.id, courseId, (enrollErr, enrolled) => {
                isEnrolled = enrolled;
                
                if (enrolled) {
                    Progress.getProgress(req.user.id, courseId, (progressErr, prog) => {
                        progress = prog;
                        res.json({ success: true, course, isEnrolled, progress });
                    });
                } else {
                    res.json({ success: true, course, isEnrolled, progress: null });
                }
            });
        } else {
            res.json({ success: true, course, isEnrolled: false, progress: null });
        }
    });
});

// ========== ENROLL IN COURSE ==========
// POST /api/courses/:id/enroll
router.post('/:id/enroll', authMiddleware, (req, res) => {
    const courseId = req.params.id;
    const userId = req.user.id;
    
    // Check if course exists
    Course.findById(courseId, (err, course) => {
        if (err || !course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }
        
        // Check if already enrolled
        Enrollment.isEnrolled(userId, courseId, (enrollErr, isEnrolled) => {
            if (enrollErr) {
                return res.status(500).json({ success: false, message: 'Database error' });
            }
            
            if (isEnrolled) {
                return res.status(400).json({ success: false, message: 'Already enrolled in this course' });
            }
            
            // Enroll user
            Enrollment.create(userId, courseId, (createErr) => {
                if (createErr) {
                    return res.status(500).json({ success: false, message: 'Failed to enroll' });
                }
                
                res.json({ success: true, message: 'Successfully enrolled in course' });
            });
        });
    });
});

// ========== UPDATE COURSE PROGRESS ==========
// PUT /api/courses/:courseId/progress
router.put('/:courseId/progress', authMiddleware, (req, res) => {
    const { courseId } = req.params;
    const { lessonId } = req.body;
    const userId = req.user.id;
    
    if (!lessonId) {
        return res.status(400).json({ success: false, message: 'Lesson ID required' });
    }
    
    // Check if enrolled
    Enrollment.isEnrolled(userId, courseId, (enrollErr, isEnrolled) => {
        if (enrollErr || !isEnrolled) {
            return res.status(403).json({ success: false, message: 'You are not enrolled in this course' });
        }
        
        // Mark lesson as complete
        Progress.completeLesson(userId, courseId, lessonId, (progressErr) => {
            if (progressErr) {
                return res.status(500).json({ success: false, message: 'Failed to update progress' });
            }
            
            // Get updated progress
            Progress.getProgress(userId, courseId, (progressErr, progress) => {
                if (progressErr) {
                    return res.status(500).json({ success: false, message: 'Failed to get progress' });
                }
                
                // Check if course is completed (100% progress)
                if (progress.percent === 100) {
                    Enrollment.complete(userId, courseId, () => {});
                }
                
                res.json({ success: true, message: 'Progress updated', progress });
            });
        });
    });
});

// ========== SEARCH COURSES ==========
// GET /api/courses/search/:query
router.get('/search/:query', (req, res) => {
    const { query } = req.params;
    
    Course.search(query, (err, courses) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Search failed' });
        }
        
        res.json({ success: true, courses });
    });
});

// ========== GET COURSE CATEGORIES ==========
// GET /api/courses/categories/all
router.get('/categories/all', (req, res) => {
    Course.getCategories((err, categories) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to fetch categories' });
        }
        
        res.json({ success: true, categories });
    });
});

module.exports = router;