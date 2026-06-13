const { body, validationResult } = require('express-validator');

const validate = {
    register: [
        body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
        body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
        body('password').notEmpty().withMessage('Password is required').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    ],
    
    login: [
        body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email'),
        body('password').notEmpty().withMessage('Password is required')
    ],
    
    forgotPassword: [
        body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email')
    ],
    
    resetPassword: [
        body('password').notEmpty().withMessage('Password is required').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
        body('confirmPassword').notEmpty().withMessage('Please confirm your password').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match')
    ],
    
    createCourse: [
        body('title').trim().notEmpty().withMessage('Course title is required').isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
        body('slug').trim().notEmpty().withMessage('Slug is required').matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).withMessage('Slug must be URL-friendly'),
        body('description').optional().isLength({ max: 5000 }).withMessage('Description too long'),
        body('category').optional()
    ],
    
    contact: [
        body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
        body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email'),
        body('message').trim().notEmpty().withMessage('Message is required').isLength({ min: 10, max: 5000 }).withMessage('Message must be between 10 and 5000 characters')
    ],
    
    newsletter: [
        body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email')
    ],
    
    updateProfile: [
        body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
        body('email').optional().trim().isEmail().withMessage('Please provide a valid email')
    ],
    
    changePassword: [
        body('currentPassword').notEmpty().withMessage('Current password is required'),
        body('newPassword').notEmpty().withMessage('New password is required').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
        body('confirmPassword').notEmpty().withMessage('Please confirm your new password').custom((value, { req }) => value === req.body.newPassword).withMessage('Passwords do not match')
    ]
};

const checkValidation = (req, res, next) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(err => ({
                field: err.param,
                message: err.msg
            }))
        });
    }
    
    next();
};

module.exports = { validate, checkValidation };