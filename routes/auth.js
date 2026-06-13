const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../services/emailService');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const db = require('../config/database');

// Generate random token
function generateToken() {
    return crypto.randomBytes(32).toString('hex');
}

// ========== REGISTER ==========
router.post('/register', async (req, res) => {
    const { name, email, password } = req.body;
    
    console.log('📝 1. Registration attempt for:', email);
    
    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    
    if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    
    User.findByEmail(email, async (err, existingUser) => {
        if (err) {
            console.error('❌ Database error:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        
        if (existingUser) {
            console.log('❌ User already exists:', email);
            return res.status(400).json({ success: false, message: 'User already exists' });
        }
        
        User.create({ name, email, password }, async (createErr, user) => {
            if (createErr) {
                console.error('❌ Create user error:', createErr);
                return res.status(500).json({ success: false, message: 'Failed to create user' });
            }
            
            console.log('✅ 2. User created in database:', email);
            
            const verificationToken = generateToken();
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 24);
            
            db.run(`INSERT INTO email_verifications (email, token, expires_at) VALUES (?, ?, ?)`,
                [email, verificationToken, expiresAt.toISOString()], (dbErr) => {
                    if (dbErr) {
                        console.error('❌ Failed to save verification token:', dbErr);
                    } else {
                        console.log('✅ 3. Verification token saved');
                    }
                });
            
            const verificationLink = `${process.env.FRONTEND_URL}/pages/secondary/verify-email.html?token=${verificationToken}`;
            console.log('✅ 4. Verification link generated:', verificationLink);
            
            try {
                console.log('📧 5. Attempting to send welcome email to:', email);
                await sendWelcomeEmail(email, name, verificationLink);
                console.log('✅ 6. Welcome email SENT successfully to:', email);
            } catch (emailErr) {
                console.error('❌ 6. Welcome email FAILED:', emailErr.message);
            }
            
            res.json({
                success: true,
                message: 'Registration successful! Please check your email to verify your account.'
            });
        });
    });
});

// ========== VERIFY EMAIL (FIXED - handles duplicate requests) ==========
router.get('/verify/:token', (req, res) => {
    const { token } = req.params;
    
    console.log('🔍 Verification request for token:', token);
    
    if (!token) {
        return res.status(400).json({ success: false, message: 'No token provided' });
    }
    
    // First, check if this token exists and is not expired
    db.get(`SELECT * FROM email_verifications WHERE token = ? AND expires_at > datetime('now')`,
        [token], (err, verification) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ success: false, message: 'Database error' });
            }
            
            if (!verification) {
                console.log('❌ Token not found or expired');
                return res.status(400).json({ success: false, message: 'Invalid or expired verification link' });
            }
            
            // Check if already used
            if (verification.used === 1) {
                console.log('⚠️ Token already used for:', verification.email);
                // Still return success because the user is already verified
                return res.json({ success: true, message: 'Email already verified! You can login.' });
            }
            
            console.log('✅ Token found for email:', verification.email);
            
            // Mark token as used
            db.run(`UPDATE email_verifications SET used = 1 WHERE id = ?`, [verification.id], (updateErr) => {
                if (updateErr) {
                    console.error('Failed to update token:', updateErr);
                } else {
                    console.log('✅ Token marked as used');
                }
            });
            
            // Verify the user
            db.run(`UPDATE users SET is_verified = 1 WHERE email = ?`, [verification.email], function(verifyErr) {
                if (verifyErr) {
                    console.error('Failed to verify user:', verifyErr);
                    return res.status(500).json({ success: false, message: 'Failed to verify user' });
                }
                
                if (this.changes === 0) {
                    console.log('No user found with email:', verification.email);
                    // User might already be verified from previous attempt
                    return res.json({ success: true, message: 'Email already verified! You can login.' });
                }
                
                console.log('✅ Email verified successfully:', verification.email);
                res.json({ success: true, message: 'Email verified successfully! You can now login.' });
            });
        });
});

// ========== LOGIN ==========
router.post('/login', (req, res) => {
    const { email, password } = req.body;
    
    console.log('🔐 Login attempt for:', email);
    
    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password required' });
    }
    
    User.findByEmail(email, (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        
        if (!user) {
            console.log('❌ User not found:', email);
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        
        if (!user.is_verified) {
            console.log('❌ Email not verified:', email);
            return res.status(401).json({ success: false, message: 'Please verify your email first. Check your inbox.' });
        }
        
        bcrypt.compare(password, user.password_hash, (compareErr, isValid) => {
            if (compareErr) {
                console.error('BCrypt error:', compareErr);
                return res.status(500).json({ success: false, message: 'Login error' });
            }
            
            if (!isValid) {
                console.log('❌ Invalid password for:', email);
                return res.status(401).json({ success: false, message: 'Invalid credentials' });
            }
            
            console.log('✅ Login successful for:', email);
            res.json({
                success: true,
                message: 'Login successful',
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            });
        });
    });
});

// ========== FORGOT PASSWORD ==========
router.post('/forgot-password', async (req, res) => {
    const { email } = req.body;
    
    console.log('🔐 1. Password reset requested for:', email);
    
    if (!email) {
        return res.status(400).json({ success: false, message: 'Email is required' });
    }
    
    User.findByEmail(email, async (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        
        if (!user) {
            console.log('❌ User not found:', email);
            return res.json({ success: true, message: 'If your email is registered, you will receive a reset link.' });
        }
        
        console.log('✅ 2. User found:', user.email, user.name);
        
        const resetToken = generateToken();
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);
        
        db.run(`INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)`,
            [email, resetToken, expiresAt.toISOString()], (dbErr) => {
                if (dbErr) {
                    console.error('Failed to save reset token:', dbErr);
                    return res.status(500).json({ success: false, message: 'Failed to process request' });
                }
                
                console.log('✅ 3. Reset token saved to database');
                
                const resetLink = `${process.env.FRONTEND_URL}/pages/secondary/reset-password.html?token=${resetToken}`;
                console.log('✅ 4. Reset link generated:', resetLink);
                
                sendPasswordResetEmail(email, user.name, resetLink)
                    .then(() => {
                        console.log('✅ 5. Password reset email SENT to:', email);
                    })
                    .catch((emailErr) => {
                        console.error('❌ 5. Email sending FAILED:', emailErr.message);
                    });
                
                res.json({ success: true, message: 'If your email is registered, you will receive a reset link.' });
            });
    });
});

// ========== RESET PASSWORD ==========
router.post('/reset-password', (req, res) => {
    const { token, password } = req.body;
    
    console.log('🔐 Reset password attempt with token:', token);
    
    if (!token) {
        return res.status(400).json({ success: false, message: 'Reset token required' });
    }
    
    if (!password || password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    
    db.get(`SELECT * FROM password_resets WHERE token = ? AND used = 0 AND expires_at > datetime('now')`,
        [token], (err, resetRecord) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ success: false, message: 'Database error' });
            }
            
            if (!resetRecord) {
                console.log('❌ Invalid or expired token');
                return res.status(400).json({ success: false, message: 'Invalid or expired reset link' });
            }
            
            console.log('✅ Valid token found for:', resetRecord.email);
            
            // Mark token as used
            db.run(`UPDATE password_resets SET used = 1 WHERE id = ?`, [resetRecord.id]);
            
            // Update password
            User.updatePassword(resetRecord.email, password, (updateErr) => {
                if (updateErr) {
                    console.error('Failed to update password:', updateErr);
                    return res.status(500).json({ success: false, message: 'Failed to reset password' });
                }
                
                console.log('✅ Password reset successfully for:', resetRecord.email);
                res.json({ success: true, message: 'Password reset successfully! You can now login.' });
            });
        });
});

module.exports = router;