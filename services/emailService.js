const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, '../data');
const subscribersFile = path.join(dataPath, 'subscribers.json');

// Ensure data directory exists
if (!fs.existsSync(dataPath)) fs.mkdirSync(dataPath, { recursive: true });
if (!fs.existsSync(subscribersFile)) fs.writeFileSync(subscribersFile, JSON.stringify([]));

// Email transporter
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

function loadSubscribers() {
    try {
        return JSON.parse(fs.readFileSync(subscribersFile, 'utf8'));
    } catch { return []; }
}

function saveSubscribers(subscribers) {
    fs.writeFileSync(subscribersFile, JSON.stringify(subscribers, null, 2));
}

// Subscribe user
async function subscribeNewsletter(email, preferences = null) {
    const subscribers = loadSubscribers();
    if (subscribers.find(s => s.email === email)) {
        return { success: false, message: 'Email already subscribed' };
    }
    
    subscribers.push({
        email,
        preferences: preferences || { blog: true, programs: true, events: true },
        subscribedAt: new Date().toISOString(),
        verified: true
    });
    saveSubscribers(subscribers);
    
    await sendWelcomeEmail(email).catch(console.error);
    return { success: true, message: 'Subscribed successfully!' };
}

// Send welcome email
async function sendWelcomeEmail(email) {
    const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #0A3A2F, #1A5A4A); padding: 30px; text-align: center; border-radius: 20px;">
        <h1 style="color: white;">AWeCCA</h1>
        <p style="color: rgba(255,255,255,0.9);">Animal Welfare Competence Center for Africa</p>
    </div>
    <div style="padding: 30px; background: #f8f8fa; border-radius: 20px; margin-top: 20px;">
        <h2 style="color: #0A3A2F;">Welcome to AWeCCA! 👋</h2>
        <p style="color: #4A6A5A;">Thank you for subscribing. You'll now receive updates about:</p>
        <ul style="color: #4A6A5A;">
            <li>✓ New blog posts</li>
            <li>✓ Program updates</li>
            <li>✓ Upcoming events</li>
        </ul>
        <div style="text-align: center; margin-top: 30px;">
            <a href="https://AWeCCA.org" style="background: #C23B22; color: white; padding: 12px 30px; text-decoration: none; border-radius: 50px;">Visit Website →</a>
        </div>
    </div>
</body>
</html>`;
    
    await transporter.sendMail({
        from: `"AWeCCA" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Welcome to AWeCCA Newsletter!',
        html
    });
}

// Send blog notification
async function notifyNewBlog(blogPost) {
    const subscribers = loadSubscribers().filter(s => s.preferences?.blog !== false);
    for (const sub of subscribers) {
        await sendBlogEmail(sub.email, blogPost).catch(console.error);
    }
    return { success: true, count: subscribers.length };
}

async function sendBlogEmail(email, blog) {
    const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #0A3A2F, #1A5A4A); padding: 20px; text-align: center; border-radius: 20px;">
        <h2 style="color: white;">📝 New Blog Post</h2>
    </div>
    <div style="padding: 25px; background: #f8f8fa; border-radius: 20px; margin-top: 20px;">
        <h2 style="color: #0A3A2F;">${blog.title}</h2>
        <p style="color: #C23B22;">${blog.date} | By ${blog.author}</p>
        <p style="color: #4A6A5A;">${blog.excerpt}</p>
        <div style="text-align: center; margin-top: 20px;">
            <a href="https://AWeCCA.org/pages/primary/blog.html?id=${blog.id}" style="background: #C23B22; color: white; padding: 10px 25px; text-decoration: none; border-radius: 50px;">Read More →</a>
        </div>
    </div>
</body>
</html>`;
    
    await transporter.sendMail({
        from: `"AWeCCA Updates" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: `📝 New Blog: ${blog.title}`,
        html
    });
}

// Send program notification
async function notifyNewProgram(program) {
    const subscribers = loadSubscribers().filter(s => s.preferences?.programs !== false);
    for (const sub of subscribers) {
        await sendProgramEmail(sub.email, program).catch(console.error);
    }
    return { success: true, count: subscribers.length };
}

async function sendProgramEmail(email, program) {
    const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #0A3A2F, #1A5A4A); padding: 20px; text-align: center; border-radius: 20px;">
        <h2 style="color: white;">🎓 New Program Available</h2>
    </div>
    <div style="padding: 25px; background: #f8f8fa; border-radius: 20px; margin-top: 20px;">
        <h2 style="color: #0A3A2F;">${program.title}</h2>
        <p style="color: #C23B22;">${program.category}</p>
        <p style="color: #4A6A5A;">${program.description}</p>
        ${program.stat ? `<p style="color: #0A3A2F; font-weight: bold;">📊 ${program.stat}</p>` : ''}
        <div style="text-align: center; margin-top: 20px;">
            <a href="https://AWeCCA.org/pages/primary/programs.html" style="background: #C23B22; color: white; padding: 10px 25px; text-decoration: none; border-radius: 50px;">View Program →</a>
        </div>
    </div>
</body>
</html>`;
    
    await transporter.sendMail({
        from: `"AWeCCA Updates" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: `🎓 New Program: ${program.title}`,
        html
    });
}

// Send event notification
async function notifyNewEvent(event) {
    const subscribers = loadSubscribers().filter(s => s.preferences?.events !== false);
    for (const sub of subscribers) {
        await sendEventEmail(sub.email, event).catch(console.error);
    }
    return { success: true, count: subscribers.length };
}

async function sendEventEmail(email, event) {
    const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #0A3A2F, #1A5A4A); padding: 20px; text-align: center; border-radius: 20px;">
        <h2 style="color: white;">📅 Upcoming Event</h2>
    </div>
    <div style="padding: 25px; background: #f8f8fa; border-radius: 20px; margin-top: 20px;">
        <h2 style="color: #0A3A2F;">${event.title}</h2>
        <p style="color: #C23B22;">📆 ${event.date} | 📍 ${event.location}</p>
        <p style="color: #4A6A5A;">${event.description}</p>
        <div style="text-align: center; margin-top: 20px;">
            <a href="https://AWeCCA.org/pages/primary/events.html" style="background: #C23B22; color: white; padding: 10px 25px; text-decoration: none; border-radius: 50px;">Register Now →</a>
        </div>
    </div>
</body>
</html>`;
    
    await transporter.sendMail({
        from: `"AWeCCA Updates" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: `📅 New Event: ${event.title}`,
        html
    });
}

module.exports = {
    subscribeNewsletter,
    notifyNewBlog,
    notifyNewProgram,
    notifyNewEvent
};