<?php
// ============================================
// AWeCCA NEWSLETTER HANDLER
// Process newsletter subscriptions
// ============================================

header('Content-Type: application/json');

// For demonstration only - implement with proper database
$email = $_POST['email'] ?? '';

if (!$email || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid email address']);
    exit;
}

// Store in database (implement your DB logic here)
// $db->insert('newsletter_subscribers', ['email' => $email, 'subscribed_at' => date('Y-m-d H:i:s')]);

// Send welcome email (implement your email service)
// mail($email, 'Welcome to AWeCCA Newsletter', 'Thank you for subscribing...');

echo json_encode(['success' => true, 'message' => 'Subscribed successfully']);
?>