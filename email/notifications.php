<?php
// ============================================
// AWeCCA NOTIFICATION HANDLER
// Send system notifications
// ============================================

function sendWelcomeEmail($userEmail, $userName) {
    $subject = "Welcome to AWeCCA!";
    $message = "Dear $userName,\n\nWelcome to the Animal Welfare Competence Center for Africa!\n\nStart exploring our free courses today.";
    // mail($userEmail, $subject, $message);
}

function sendCertificateEmail($userEmail, $userName, $courseName, $certificateUrl) {
    $subject = "Your AWeCCA Certificate - $courseName";
    $message = "Dear $userName,\n\nCongratulations on completing $courseName!\n\nDownload your certificate: $certificateUrl";
    // mail($userEmail, $subject, $message);
}

function sendPasswordResetEmail($userEmail, $resetToken) {
    $subject = "Reset Your AWeCCA Password";
    $resetLink = "https://AWeCCA.org/reset-password.html?token=$resetToken";
    $message = "Click here to reset your password: $resetLink";
    // mail($userEmail, $subject, $message);
}
?>