const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const emailService = require('../services/emailService');

const blogsFile = path.join(__dirname, '../data/blogs.json');

function readBlogs() {
    try { return JSON.parse(fs.readFileSync(blogsFile, 'utf8')); }
    catch { return []; }
}

function writeBlogs(data) {
    fs.writeFileSync(blogsFile, JSON.stringify(data, null, 2));
}

// Get all blogs
router.get('/', (req, res) => {
    const blogs = readBlogs();
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    res.json(limit ? blogs.slice(0, limit) : blogs);
});

// Get single blog
router.get('/:id', (req, res) => {
    const blog = readBlogs().find(b => b.id === req.params.id);
    blog ? res.json(blog) : res.status(404).json({ error: 'Not found' });
});

// Create blog (sends email notification)
router.post('/', async (req, res) => {
    const blogs = readBlogs();
    const newBlog = {
        id: `blog-${Date.now()}`,
        ...req.body,
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        createdAt: new Date().toISOString()
    };
    blogs.unshift(newBlog);
    writeBlogs(blogs);
    
    // Send email to subscribers
    await emailService.notifyNewBlog(newBlog);
    
    res.json({ success: true, blog: newBlog });
});

// Update blog
router.put('/:id', (req, res) => {
    const blogs = readBlogs();
    const index = blogs.findIndex(b => b.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });
    
    blogs[index] = { ...blogs[index], ...req.body };
    writeBlogs(blogs);
    res.json({ success: true, blog: blogs[index] });
});

// Delete blog
router.delete('/:id', (req, res) => {
    const blogs = readBlogs().filter(b => b.id !== req.params.id);
    writeBlogs(blogs);
    res.json({ success: true });
});

module.exports = router;