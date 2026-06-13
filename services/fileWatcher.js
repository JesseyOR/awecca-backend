const chokidar = require('chokidar');
const fs = require('fs');
const path = require('path');
const emailService = require('./emailService');

// Store the last content hash to detect actual changes
const contentHashes = new Map();

// Paths to your HTML files
const BLOG_HTML_PATH = path.join(__dirname, '../../pages/primary/blog.html');
const PROGRAMS_HTML_PATH = path.join(__dirname, '../../pages/primary/programs.html');
const EVENTS_HTML_PATH = path.join(__dirname, '../../pages/primary/events.html');

// Helper: Extract blog posts from HTML
function extractBlogPosts(htmlContent) {
    const posts = [];
    // Look for blog post cards in the HTML
    const postMatches = htmlContent.matchAll(/<div class="blog-card[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/gi);
    
    for (const match of postMatches) {
        const cardHtml = match[1];
        
        // Extract title
        const titleMatch = cardHtml.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
        const title = titleMatch ? titleMatch[1].trim() : '';
        
        // Extract date
        const dateMatch = cardHtml.match(/<div class="blog-date"[^>]*>([\s\S]*?)<\/div>/i);
        const date = dateMatch ? dateMatch[1].trim() : '';
        
        // Extract excerpt
        const excerptMatch = cardHtml.match(/<p[^>]*class="blog-excerpt"[^>]*>([\s\S]*?)<\/p>/i);
        const excerpt = excerptMatch ? excerptMatch[1].trim() : '';
        
        if (title) {
            posts.push({ title, date, excerpt });
        }
    }
    
    return posts;
}

// Helper: Extract programs from HTML
function extractPrograms(htmlContent) {
    const programs = [];
    const programMatches = htmlContent.matchAll(/<div class="program-card[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi);
    
    for (const match of programMatches) {
        const cardHtml = match[1];
        
        const titleMatch = cardHtml.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
        const title = titleMatch ? titleMatch[1].trim() : '';
        
        const descMatch = cardHtml.match(/<p[^>]*class="program-description"[^>]*>([\s\S]*?)<\/p>/i);
        const description = descMatch ? descMatch[1].trim() : '';
        
        const statMatch = cardHtml.match(/<div class="program-stat"[^>]*>([\s\S]*?)<\/div>/i);
        const stat = statMatch ? statMatch[1].trim() : '';
        
        if (title) {
            programs.push({ title, description, stat });
        }
    }
    
    return programs;
}

// Helper: Extract events from HTML
function extractEvents(htmlContent) {
    const events = [];
    const eventMatches = htmlContent.matchAll(/<div class="event-card[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi);
    
    for (const match of eventMatches) {
        const cardHtml = match[1];
        
        const titleMatch = cardHtml.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
        const title = titleMatch ? titleMatch[1].trim() : '';
        
        const dateMatch = cardHtml.match(/<div class="event-date"[^>]*>([\s\S]*?)<\/div>/i);
        const date = dateMatch ? dateMatch[1].trim() : '';
        
        const locationMatch = cardHtml.match(/<div class="event-location"[^>]*>([\s\S]*?)<\/div>/i);
        const location = locationMatch ? locationMatch[1].trim() : '';
        
        const descMatch = cardHtml.match(/<p[^>]*class="event-description"[^>]*>([\s\S]*?)<\/p>/i);
        const description = descMatch ? descMatch[1].trim() : '';
        
        if (title) {
            events.push({ title, date, location, description });
        }
    }
    
    return events;
}

// Generate hash of content to detect changes
function generateHash(content) {
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
        const char = content.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString();
}

// Check for new blog posts and send notifications
async function checkForNewBlogPosts(htmlContent) {
    const currentPosts = extractBlogPosts(htmlContent);
    const hash = generateHash(JSON.stringify(currentPosts));
    const lastHash = contentHashes.get('blogs');
    
    if (lastHash && lastHash !== hash) {
        // Find new posts (compare with previous)
        const previousPosts = JSON.parse(contentHashes.get('blogsData') || '[]');
        const newPosts = currentPosts.filter(current => 
            !previousPosts.some(prev => prev.title === current.title)
        );
        
        for (const post of newPosts) {
            console.log(`📝 New blog post detected: ${post.title}`);
            await emailService.notifyNewBlog({
                id: `blog-${Date.now()}`,
                title: post.title,
                excerpt: post.excerpt,
                date: post.date || new Date().toLocaleDateString(),
                author: 'AWeCCA Team'
            });
        }
    }
    
    contentHashes.set('blogs', hash);
    contentHashes.set('blogsData', JSON.stringify(currentPosts));
}

// Check for new programs
async function checkForNewPrograms(htmlContent) {
    const currentPrograms = extractPrograms(htmlContent);
    const hash = generateHash(JSON.stringify(currentPrograms));
    const lastHash = contentHashes.get('programs');
    
    if (lastHash && lastHash !== hash) {
        const previousPrograms = JSON.parse(contentHashes.get('programsData') || '[]');
        const newPrograms = currentPrograms.filter(current =>
            !previousPrograms.some(prev => prev.title === current.title)
        );
        
        for (const program of newPrograms) {
            console.log(`🎓 New program detected: ${program.title}`);
            await emailService.notifyNewProgram({
                id: `program-${Date.now()}`,
                title: program.title,
                description: program.description,
                category: 'Program Update',
                stat: program.stat
            });
        }
    }
    
    contentHashes.set('programs', hash);
    contentHashes.set('programsData', JSON.stringify(currentPrograms));
}

// Check for new events
async function checkForNewEvents(htmlContent) {
    const currentEvents = extractEvents(htmlContent);
    const hash = generateHash(JSON.stringify(currentEvents));
    const lastHash = contentHashes.get('events');
    
    if (lastHash && lastHash !== hash) {
        const previousEvents = JSON.parse(contentHashes.get('eventsData') || '[]');
        const newEvents = currentEvents.filter(current =>
            !previousEvents.some(prev => prev.title === current.title)
        );
        
        for (const event of newEvents) {
            console.log(`📅 New event detected: ${event.title}`);
            await emailService.notifyNewEvent({
                id: `event-${Date.now()}`,
                title: event.title,
                description: event.description,
                date: event.date,
                location: event.location,
                type: 'Event'
            });
        }
    }
    
    contentHashes.set('events', hash);
    contentHashes.set('eventsData', JSON.stringify(currentEvents));
}

// Watch HTML files for changes
function startFileWatcher() {
    console.log('👀 Starting file watcher...');
    
    // Initial load of all files
    if (fs.existsSync(BLOG_HTML_PATH)) {
        const blogContent = fs.readFileSync(BLOG_HTML_PATH, 'utf8');
        checkForNewBlogPosts(blogContent);
    }
    if (fs.existsSync(PROGRAMS_HTML_PATH)) {
        const programsContent = fs.readFileSync(PROGRAMS_HTML_PATH, 'utf8');
        checkForNewPrograms(programsContent);
    }
    if (fs.existsSync(EVENTS_HTML_PATH)) {
        const eventsContent = fs.readFileSync(EVENTS_HTML_PATH, 'utf8');
        checkForNewEvents(eventsContent);
    }
    
    // Watch for changes
    const watcher = chokidar.watch([
        BLOG_HTML_PATH,
        PROGRAMS_HTML_PATH,
        EVENTS_HTML_PATH
    ], {
        persistent: true,
        ignoreInitial: true
    });
    
    watcher.on('change', async (filePath) => {
        console.log(`📄 File changed: ${filePath}`);
        const content = fs.readFileSync(filePath, 'utf8');
        
        if (filePath === BLOG_HTML_PATH) {
            await checkForNewBlogPosts(content);
        } else if (filePath === PROGRAMS_HTML_PATH) {
            await checkForNewPrograms(content);
        } else if (filePath === EVENTS_HTML_PATH) {
            await checkForNewEvents(content);
        }
    });
    
    console.log('✅ File watcher started. Monitoring for changes...');
}

module.exports = { startFileWatcher };