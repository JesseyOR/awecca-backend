const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Progress = require('../models/Progress');
const { authMiddleware } = require('../middleware/auth');
const { validate, checkValidation } = require('../middleware/validation');

// ========== GET PROFILE ==========
// GET /api/users/profile
router.get('/profile', authMiddleware, (req, res) => {
    User.findById(req.user.id, (err, user) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        
        res.json({ success: true, user });
    });
});

// ========== UPDATE PROFILE ==========
// PUT /api/users/profile
router.put('/profile', authMiddleware, validate.updateProfile, checkValidation, (req, res) => {
    const { name, email } = req.body;
    const updates = {};
    
    if (name) updates.name = name;
    if (email) updates.email = email;
    
    User.update(req.user.id, updates, (err, result) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to update profile' });
        }
        
        res.json({ success: true, message: 'Profile updated successfully' });
    });
});

// ========== CHANGE PASSWORD ==========
// PUT /api/users/password
router.put('/password', authMiddleware, validate.changePassword, checkValidation, (req, res) => {
    const { currentPassword, newPassword } = req.body;
    
    User.findById(req.user.id, (err, user) => {
        if (err || !user) {
            return res.status(500).json({ success: false, message: 'User not found' });
        }
        
        User.verifyPassword(currentPassword, user.password_hash, (verifyErr, isValid) => {
            if (verifyErr) {
                return res.status(500).json({ success: false, message: 'Error verifying password' });
            }
            
            if (!isValid) {
                return res.status(401).json({ success: false, message: 'Current password is incorrect' });
            }
            
            User.updatePassword(req.user.id, newPassword, (updateErr) => {
                if (updateErr) {
                    return res.status(500).json({ success: false, message: 'Failed to update password' });
                }
                
                res.json({ success: true, message: 'Password changed successfully' });
            });
        });
    });
});

// ========== GET MY COURSES ==========
// GET /api/users/courses
router.get('/courses', authMiddleware, (req, res) => {
    Enrollment.getUserCourses(req.user.id, (err, courses) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to fetch courses' });
        }
        
        res.json({ success: true, courses });
    });
});

// ========== DELETE ACCOUNT ==========
// DELETE /api/users/account
router.delete('/account', authMiddleware, (req, res) => {
    User.delete(req.user.id, (err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to delete account' });
        }
        
        res.json({ success: true, message: 'Account deleted successfully' });
    });
});

module.exports = router;