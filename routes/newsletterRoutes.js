const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const emailService = require('../services/emailService');

// Path to data files
const dataPath = path.join(__dirname, '../data');
const blogsFile = path.join(dataPath, 'blogs.json');
const programsFile = path.join(dataPath, 'programs.json');
const eventsFile = path.join(dataPath, 'events.json');

// Helper function to read JSON files
function readJSON(filePath) {
    try {
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error(`Error reading ${filePath}:`, err);
        return [];
    }
}

// Helper function to write JSON files
function writeJSON(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error(`Error writing ${filePath}:`, err);
    }
}

// ============ SUBSCRIBER ROUTES ============

// Subscribe to newsletter
router.post('/subscribe', async (req, res) => {
    const { email, preferences } = req.body;
    
    if (!email) {
        return res.status(400).json({ success: false, message: 'Email is required' });
    }
    
    const result = await emailService.subscribeNewsletter(email, preferences);
    res.json(result);
});

// Unsubscribe from newsletter
router.post('/unsubscribe', async (req, res) => {
    const { email } = req.body;
    const result = await emailService.unsubscribeNewsletter(email);
    res.json(result);
});

// Get all subscribers (admin only - protect in production)
router.get('/subscribers', (req, res) => {
    const subscribers = emailService.getSubscribers();
    res.json({ subscribers });
});

// ============ BLOG ROUTES ============

// Get all blogs
router.get('/blogs', (req, res) => {
    const blogs = readJSON(blogsFile);
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const result = limit ? blogs.slice(0, limit) : blogs;
    res.json(result);
});

// Get single blog by ID
router.get('/blogs/:id', (req, res) => {
    const blogs = readJSON(blogsFile);
    const blog = blogs.find(b => b.id === req.params.id);
    if (blog) {
        res.json(blog);
    } else {
        res.status(404).json({ error: 'Blog not found' });
    }
});

// Create new blog (will send email notification)
router.post('/blogs', async (req, res) => {
    const blogs = readJSON(blogsFile);
    const newBlog = {
        id: `blog-${Date.now()}`,
        ...req.body,
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    };
    
    blogs.unshift(newBlog);
    writeJSON(blogsFile, blogs);
    
    // Send email notification to subscribers
    await emailService.notifyNewBlog(newBlog);
    
    res.json({ success: true, blog: newBlog });
});

// Update blog
router.put('/blogs/:id', (req, res) => {
    const blogs = readJSON(blogsFile);
    const index = blogs.findIndex(b => b.id === req.params.id);
    
    if (index !== -1) {
        blogs[index] = { ...blogs[index], ...req.body };
        writeJSON(blogsFile, blogs);
        res.json({ success: true, blog: blogs[index] });
    } else {
        res.status(404).json({ error: 'Blog not found' });
    }
});

// Delete blog
router.delete('/blogs/:id', (req, res) => {
    const blogs = readJSON(blogsFile);
    const filtered = blogs.filter(b => b.id !== req.params.id);
    writeJSON(blogsFile, filtered);
    res.json({ success: true });
});

// ============ PROGRAM ROUTES ============

// Get all programs
router.get('/programs', (req, res) => {
    const programs = readJSON(programsFile);
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const result = limit ? programs.slice(0, limit) : programs;
    res.json(result);
});

// Get single program by ID
router.get('/programs/:id', (req, res) => {
    const programs = readJSON(programsFile);
    const program = programs.find(p => p.id === req.params.id);
    if (program) {
        res.json(program);
    } else {
        res.status(404).json({ error: 'Program not found' });
    }
});

// Create new program (will send email notification)
router.post('/programs', async (req, res) => {
    const programs = readJSON(programsFile);
    const newProgram = {
        id: `program-${Date.now()}`,
        ...req.body
    };
    
    programs.push(newProgram);
    writeJSON(programsFile, programs);
    
    // Send email notification to subscribers
    await emailService.notifyNewProgram(newProgram);
    
    res.json({ success: true, program: newProgram });
});

// Update program
router.put('/programs/:id', (req, res) => {
    const programs = readJSON(programsFile);
    const index = programs.findIndex(p => p.id === req.params.id);
    
    if (index !== -1) {
        programs[index] = { ...programs[index], ...req.body };
        writeJSON(programsFile, programs);
        res.json({ success: true, program: programs[index] });
    } else {
        res.status(404).json({ error: 'Program not found' });
    }
});

// Delete program
router.delete('/programs/:id', (req, res) => {
    const programs = readJSON(programsFile);
    const filtered = programs.filter(p => p.id !== req.params.id);
    writeJSON(programsFile, filtered);
    res.json({ success: true });
});

// ============ EVENT ROUTES ============

// Get all events
router.get('/events', (req, res) => {
    const events = readJSON(eventsFile);
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const result = limit ? events.slice(0, limit) : events;
    res.json(result);
});

// Get single event by ID
router.get('/events/:id', (req, res) => {
    const events = readJSON(eventsFile);
    const event = events.find(e => e.id === req.params.id);
    if (event) {
        res.json(event);
    } else {
        res.status(404).json({ error: 'Event not found' });
    }
});

// Create new event (will send email notification)
router.post('/events', async (req, res) => {
    const events = readJSON(eventsFile);
    const newEvent = {
        id: `event-${Date.now()}`,
        ...req.body
    };
    
    events.push(newEvent);
    writeJSON(eventsFile, events);
    
    // Send email notification to subscribers
    await emailService.notifyNewEvent(newEvent);
    
    res.json({ success: true, event: newEvent });
});

// Update event
router.put('/events/:id', (req, res) => {
    const events = readJSON(eventsFile);
    const index = events.findIndex(e => e.id === req.params.id);
    
    if (index !== -1) {
        events[index] = { ...events[index], ...req.body };
        writeJSON(eventsFile, events);
        res.json({ success: true, event: events[index] });
    } else {
        res.status(404).json({ error: 'Event not found' });
    }
});

// Delete event
router.delete('/events/:id', (req, res) => {
    const events = readJSON(eventsFile);
    const filtered = events.filter(e => e.id !== req.params.id);
    writeJSON(eventsFile, filtered);
    res.json({ success: true });
});

// ============ NOTIFICATION ROUTES (Admin) ============

// Manually trigger blog notification
router.post('/notify/blog', async (req, res) => {
    const { blogPost } = req.body;
    const result = await emailService.notifyNewBlog(blogPost);
    res.json(result);
});

// Manually trigger program notification
router.post('/notify/program', async (req, res) => {
    const { program } = req.body;
    const result = await emailService.notifyNewProgram(program);
    res.json(result);
});

// Manually trigger event notification
router.post('/notify/event', async (req, res) => {
    const { event } = req.body;
    const result = await emailService.notifyNewEvent(event);
    res.json(result);
});

module.exports = router;