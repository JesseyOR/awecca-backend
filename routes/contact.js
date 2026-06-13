const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { sendContactAutoReply, sendAdminNotification } = require('../services/emailService');

// Newsletter subscription (already working)
router.post('/newsletter/subscribe', (req, res) => {
    const { email } = req.body;
    
    if (!email) {
        return res.status(400).json({ success: false, message: 'Email required' });
    }
    
    db.run(`INSERT OR REPLACE INTO newsletter (email, is_active, subscribed_at) VALUES (?, 1, CURRENT_TIMESTAMP)`,
        [email], function(err) {
            if (err) {
                return res.status(500).json({ success: false, message: 'Database error' });
            }
            
            // Send email using the existing function
            const { sendNewsletterEmail } = require('../services/emailService');
            if (sendNewsletterEmail) {
                sendNewsletterEmail(email).catch(e => console.error('Newsletter email error:', e.message));
            }
            
            res.json({ success: true, message: 'Successfully subscribed!' });
        });
});

// ========== CONTACT FORM (with auto-reply and admin notification) ==========
router.post('/contact', async (req, res) => {
    const { name, email, subject, message } = req.body;
    
    console.log('📧 Contact form submission from:', name, email);
    
    if (!name || !email || !message) {
        return res.status(400).json({ success: false, message: 'Name, email, and message are required' });
    }
    
    // Save to database
    db.run(`INSERT INTO contact_messages (name, email, subject, message, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [name, email, subject || 'General Inquiry', message], async function(err) {
            if (err) {
                console.error('Contact DB error:', err);
                return res.status(500).json({ success: false, message: 'Failed to save message' });
            }
            
            console.log('✅ Contact message saved');
            
            // Send auto-reply to user
            try {
                await sendContactAutoReply(email, name);
                console.log('✅ Auto-reply sent to:', email);
            } catch (emailErr) {
                console.error('❌ Auto-reply error:', emailErr.message);
            }
            
            // Send admin notification
            try {
                await sendAdminNotification(name, email, message, subject);
                console.log('✅ Admin notification sent');
            } catch (adminErr) {
                console.error('❌ Admin notification error:', adminErr.message);
            }
            
            res.json({ success: true, message: 'Message sent successfully! We will get back to you soon.' });
        });
});

module.exports = router;