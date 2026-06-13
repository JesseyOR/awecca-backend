require('dotenv').config();
const nodemailer = require('nodemailer');

async function testEmail() {
    console.log('📧 Testing email with:', process.env.EMAIL_USER);
    
    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT),
        secure: false,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    try {
        // Verify connection
        await transporter.verify();
        console.log('✅ Connection verified - credentials work!');
        
        // Send test email to YOUR personal email
        const info = await transporter.sendMail({
            from: `"AWeCCA Test" <${process.env.EMAIL_USER}>`,
            to: 'omallajessey@gmail.com',  
            subject: 'AWeCCA Email Test - Please Check',
            html: `
                <h1>🐘 AWeCCA Email Test</h1>
                <p>This is a test email to verify the system is working.</p>
                <p>If you received this, your email setup is correct!</p>
                <p>Time sent: ${new Date().toLocaleString()}</p>
            `
        });
        
        console.log('✅ Email sent! Message ID:', info.messageId);
        console.log('📧 Check your inbox (and spam folder)');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.code === 'EAUTH') {
            console.error('   Authentication failed. Check your App Password.');
        }
    }
}

testEmail();