const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const Progress = require('../models/Progress');
const PdfService = require('../services/pdfService');
const EmailService = require('../services/emailService');
const { authMiddleware } = require('../middleware/auth');

// ========== GET MY CERTIFICATES ==========
// GET /api/certificates
router.get('/', authMiddleware, (req, res) => {
    Certificate.getUserCertificates(req.user.id, (err, certificates) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Failed to fetch certificates' });
        }
        
        res.json({ success: true, certificates });
    });
});

// ========== GENERATE CERTIFICATE ==========
// POST /api/certificates/:courseId
router.post('/:courseId', authMiddleware, async (req, res) => {
    const { courseId } = req.params;
    const userId = req.user.id;
    
    // Check if already has certificate
    Certificate.hasCertificate(userId, courseId, async (err, hasCert) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        
        if (hasCert) {
            return res.status(400).json({ success: false, message: 'Certificate already exists for this course' });
        }
        
        // Check if course is completed (100% progress)
        Progress.getProgress(userId, courseId, async (progressErr, progress) => {
            if (progressErr) {
                return res.status(500).json({ success: false, message: 'Failed to check progress' });
            }
            
            if (progress.percent < 100) {
                return res.status(400).json({ success: false, message: 'Complete all lessons first', progress: progress.percent });
            }
            
            // Get course details
            const Course = require('../models/Course');
            Course.findById(courseId, async (courseErr, course) => {
                if (courseErr || !course) {
                    return res.status(404).json({ success: false, message: 'Course not found' });
                }
                
                // Get user details
                const User = require('../models/User');
                User.findById(userId, async (userErr, user) => {
                    if (userErr || !user) {
                        return res.status(404).json({ success: false, message: 'User not found' });
                    }
                    
                    // Create certificate record
                    Certificate.create(userId, courseId, async (certErr, certificate) => {
                        if (certErr) {
                            return res.status(500).json({ success: false, message: 'Failed to create certificate' });
                        }
                        
                        // Generate PDF
                        const certData = {
                            user_name: user.name,
                            course_title: course.title,
                            certificate_number: certificate.certificate_number,
                            issued_date: new Date().toISOString()
                        };
                        
                        PdfService.generateCertificate(certData, async (pdfErr, pdfResult) => {
                            if (pdfErr) {
                                console.error('PDF generation error:', pdfErr);
                                // Still return certificate info even if PDF fails
                                return res.json({
                                    success: true,
                                    message: 'Certificate created but PDF generation failed',
                                    certificate: {
                                        id: certificate.id,
                                        number: certificate.certificate_number,
                                        issued_date: new Date().toISOString()
                                    }
                                });
                            }
                            
                            // Send certificate email
                            const certLink = `${process.env.FRONTEND_URL}/certificate.html?id=${certificate.id}`;
                            await EmailService.sendCertificateEmail(user.email, user.name, course.title, certLink);
                            
                            res.json({
                                success: true,
                                message: 'Certificate generated successfully',
                                certificate: {
                                    id: certificate.id,
                                    number: certificate.certificate_number,
                                    issued_date: new Date().toISOString(),
                                    pdf_url: pdfResult.url
                                }
                            });
                        });
                    });
                });
            });
        });
    });
});

// ========== DOWNLOAD CERTIFICATE ==========
// GET /api/certificates/:id/download
router.get('/:id/download', authMiddleware, (req, res) => {
    const certId = req.params.id;
    
    Certificate.findById(certId, (err, certificate) => {
        if (err || !certificate) {
            return res.status(404).json({ success: false, message: 'Certificate not found' });
        }
        
        // Check if certificate belongs to user or user is admin
        if (certificate.user_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }
        
        // Find PDF file
        const pdfPath = path.join(__dirname, '../uploads/certificates', `certificate_${certificate.certificate_number}.pdf`);
        
        if (!fs.existsSync(pdfPath)) {
            return res.status(404).json({ success: false, message: 'PDF file not found' });
        }
        
        // Increment download count
        Certificate.incrementDownload(certId, () => {});
        
        // Send file
        res.download(pdfPath, `AWeCCA_Certificate_${certificate.certificate_number}.pdf`);
    });
});

// ========== VERIFY CERTIFICATE ==========
// GET /api/certificates/verify/:number
router.get('/verify/:number', (req, res) => {
    const { number } = req.params;
    
    Certificate.findByNumber(number, (err, certificate) => {
        if (err || !certificate) {
            return res.status(404).json({ 
                success: false, 
                verified: false,
                message: 'Certificate not found or invalid' 
            });
        }
        
        res.json({
            success: true,
            verified: true,
            certificate: {
                number: certificate.certificate_number,
                user_name: certificate.user_name,
                course_title: certificate.course_title,
                issued_date: certificate.issued_at
            }
        });
    });
});

module.exports = router;