const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const { Resend } = require('resend');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Database connection
const pool = new Pool({ 
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

// Resend email setup
const resend = new Resend(process.env.RESEND_API_KEY);
const EMAIL_FROM = process.env.EMAIL_FROM || 'onboarding@resend.dev';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'omallajessey@gmail.com';

// ========== EMAIL FUNCTIONS ==========

async function sendWelcomeEmail(to, name) {
    try {
        await resend.emails.send({
            from: EMAIL_FROM,
            to: to,
            subject: 'Welcome to AWeCCA! 🐾',
            html: `
                <div style="font-family: Arial; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9; border-radius: 20px;">
                    <h1 style="color: #0A3A2F;">Welcome to AWeCCA, ${name}! 🎉</h1>
                    <p>Thank you for joining the <strong>Animal Welfare Competence Center for Africa</strong>.</p>
                    <p>You can now:</p>
                    <ul>
                        <li>Access our e-learning courses</li>
                        <li>Register for events</li>
                        <li>Receive updates on animal welfare in Africa</li>
                    </ul>
                    <p>Best regards,<br><strong>AWeCCA Team</strong></p>
                    <hr>
                    <p style="font-size: 12px; color: #666;">Animal Welfare Competence Center for Africa</p>
                </div>
            `
        });
        console.log(`✅ Welcome email sent to ${to}`);
    } catch (err) {
        console.log('❌ Welcome email error:', err.message);
    }
}

async function sendContactEmail(name, email, message) {
    try {
        await resend.emails.send({
            from: EMAIL_FROM,
            to: ADMIN_EMAIL,
            replyTo: email,
            subject: `📬 New Contact Message from ${name}`,
            html: `
                <div style="font-family: Arial; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #0A3A2F;">New Contact Form Submission</h2>
                    <p><strong>Name:</strong> ${name}</p>
                    <p><strong>Email:</strong> ${email}</p>
                    <p><strong>Message:</strong></p>
                    <p style="background: #f5f5f5; padding: 15px; border-radius: 10px;">${message}</p>
                    <hr>
                    <p style="font-size: 12px; color: #666;">From AWeCCA website contact form</p>
                </div>
            `
        });
        console.log(`✅ Contact email sent from ${email}`);
    } catch (err) {
        console.log('❌ Contact email error:', err.message);
    }
}

async function sendNewsletterConfirm(email, name) {
    try {
        await resend.emails.send({
            from: EMAIL_FROM,
            to: email,
            subject: '✅ Subscribed to AWeCCA Newsletter',
            html: `
                <div style="font-family: Arial; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #0A3A2F;">You're subscribed! 🎉</h2>
                    <p>Thank you ${name ? name : 'friend'} for subscribing to the AWeCCA newsletter.</p>
                    <p>You'll receive updates about:</p>
                    <ul>
                        <li>New e-learning courses</li>
                        <li>Upcoming events</li>
                        <li>Animal welfare news in Africa</li>
                    </ul>
                    <p>Best regards,<br><strong>AWeCCA Team</strong></p>
                </div>
            `
        });
        console.log(`✅ Newsletter confirmation sent to ${email}`);
    } catch (err) {
        console.log('❌ Newsletter error:', err.message);
    }
}

// ========== API ENDPOINTS ==========

app.get('/', (req, res) => {
    res.json({ 
        message: 'AWeCCA API is running!',
        endpoints: {
            register: 'POST /api/register',
            login: 'POST /api/login',
            contact: 'POST /api/contact',
            subscribe: 'POST /api/subscribe'
        }
    });
});

// REGISTER endpoint
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        const existing = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Email already registered' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const result = await pool.query(
            'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email',
            [name, email, hashedPassword]
        );
        
        // Send welcome email
        await sendWelcomeEmail(email, name);
        
        res.json({ 
            success: true, 
            message: 'Registration successful! Welcome email sent.'
        });
        
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// LOGIN endpoint
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        
        const user = result.rows[0];
        const valid = await bcrypt.compare(password, user.password);
        
        if (!valid) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        
        const token = jwt.sign(
            { userId: user.id, email: user.email, name: user.name }, 
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({ success: true, token, name: user.name, email: user.email });
        
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// CONTACT FORM endpoint
app.post('/api/contact', async (req, res) => {
    try {
        const { name, email, message } = req.body;
        
        if (!name || !email || !message) {
            return res.status(400).json({ error: 'All fields required' });
        }
        
        await sendContactEmail(name, email, message);
        
        res.json({ success: true, message: 'Message sent! We will get back to you soon.' });
        
    } catch (err) {
        console.error('Contact error:', err);
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// NEWSLETTER SUBSCRIBE endpoint
app.post('/api/subscribe', async (req, res) => {
    try {
        const { email, name } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email required' });
        }
        
        const existing = await pool.query('SELECT * FROM subscribers WHERE email = $1', [email]);
        
        if (existing.rows.length === 0) {
            await pool.query(
                'INSERT INTO subscribers (email, name, subscribed_at) VALUES ($1, $2, NOW())',
                [email, name || null]
            );
        }
        
        await sendNewsletterConfirm(email, name);
        
        res.json({ success: true, message: 'Subscribed successfully! Check your email.' });
        
    } catch (err) {
        console.error('Subscribe error:', err);
        res.status(500).json({ error: 'Failed to subscribe' });
    }
});

// Create tables
async function initDatabase() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        await pool.query(`
            CREATE TABLE IF NOT EXISTS subscribers (
                id SERIAL PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT NULL,
                name VARCHAR(255),
                subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Database tables ready');
    } catch (err) {
        console.log('Table creation error:', err);
    }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
    await initDatabase();
    console.log(`==================================================`);
    console.log(`🚀 AWeCCA BACKEND RUNNING`);
    console.log(`==================================================`);
    console.log(`📍 API: https://awecca-backend.onrender.com`);
    console.log(`📧 Email: ${EMAIL_FROM}`);
    console.log(`==================================================`);
});