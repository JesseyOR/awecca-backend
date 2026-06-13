const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const PdfService = {
    // Generate certificate PDF
    generateCertificate: (certificateData, callback) => {
        const { user_name, course_title, certificate_number, issued_date } = certificateData;
        
        // Create uploads/certificates directory if it doesn't exist
        const certDir = path.join(__dirname, '../uploads/certificates');
        if (!fs.existsSync(certDir)) {
            fs.mkdirSync(certDir, { recursive: true });
        }
        
        const filename = `certificate_${certificate_number}.pdf`;
        const filepath = path.join(certDir, filename);
        
        // Create PDF
        const doc = new PDFDocument({
            layout: 'landscape',
            size: 'A4',
            margins: { top: 50, bottom: 50, left: 50, right: 50 }
        });
        
        // Pipe to file
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);
        
        // Add border
        doc.rect(30, 30, doc.page.width - 60, doc.page.height - 60)
           .strokeColor('#0A3A2F')
           .lineWidth(3)
           .stroke();
        
        doc.rect(40, 40, doc.page.width - 80, doc.page.height - 80)
           .strokeColor('#C23B22')
           .lineWidth(1)
           .stroke();
        
        // Add logo/icon
        doc.fontSize(60)
           .fillColor('#E6B422')
           .text('🐘', doc.page.width / 2 - 30, 70, { align: 'center' });
        
        // Add title
        doc.fontSize(28)
           .fillColor('#0A3A2F')
           .font('Helvetica-Bold')
           .text('CERTIFICATE OF COMPLETION', 0, 140, { align: 'center' });
        
        doc.fontSize(14)
           .fillColor('#555')
           .font('Helvetica')
           .text('This certificate is proudly presented to', 0, 200, { align: 'center' });
        
        // Add recipient name
        doc.fontSize(32)
           .fillColor('#C23B22')
           .font('Helvetica-Bold')
           .text(user_name, 0, 240, { align: 'center' });
        
        // Add course name
        doc.fontSize(16)
           .fillColor('#333')
           .font('Helvetica')
           .text('for successfully completing the course', 0, 310, { align: 'center' });
        
        doc.fontSize(22)
           .fillColor('#0A3A2F')
           .font('Helvetica-Bold')
           .text(course_title, 0, 350, { align: 'center' });
        
        // Add line
        doc.moveTo(200, 410)
           .lineTo(doc.page.width - 200, 410)
           .strokeColor('#7EC8E0')
           .lineWidth(1)
           .stroke();
        
        // Add certificate number
        doc.fontSize(10)
           .fillColor('#888')
           .font('Helvetica')
           .text(`Certificate Number: ${certificate_number}`, 50, doc.page.height - 80);
        
        // Add date
        const formattedDate = new Date(issued_date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        doc.text(`Issued Date: ${formattedDate}`, 50, doc.page.height - 65);
        
        // Add signature line
        doc.text('_________________________', doc.page.width - 200, doc.page.height - 80);
        doc.fontSize(9)
           .text('Executive Director', doc.page.width - 200, doc.page.height - 65);
        
        // Add AWeCCA seal text
        doc.fontSize(9)
           .fillColor('#0A3A2F')
           .text('AWeCCA', doc.page.width / 2 - 20, doc.page.height - 45, { align: 'center' });
        doc.fontSize(8)
           .fillColor('#555')
           .text('Animal Welfare Competence Center for Africa', doc.page.width / 2 - 90, doc.page.height - 35, { align: 'center' });
        
        // Finalize PDF
        doc.end();
        
        // Wait for stream to finish
        stream.on('finish', () => {
            callback(null, { filename, filepath, url: `/uploads/certificates/${filename}` });
        });
        
        stream.on('error', (err) => {
            callback(err);
        });
    },
    
    // Delete certificate PDF
    deleteCertificate: (filename, callback) => {
        const filepath = path.join(__dirname, '../uploads/certificates', filename);
        
        if (fs.existsSync(filepath)) {
            fs.unlink(filepath, (err) => {
                callback(err);
            });
        } else {
            callback(null);
        }
    }
};

module.exports = PdfService;