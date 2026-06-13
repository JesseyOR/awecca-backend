const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const emailService = require('../services/emailService');

const eventsFile = path.join(__dirname, '../data/events.json');

function readEvents() {
    try { return JSON.parse(fs.readFileSync(eventsFile, 'utf8')); }
    catch { return []; }
}

function writeEvents(data) {
    fs.writeFileSync(eventsFile, JSON.stringify(data, null, 2));
}

router.get('/', (req, res) => {
    const events = readEvents();
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    res.json(limit ? events.slice(0, limit) : events);
});

router.get('/:id', (req, res) => {
    const event = readEvents().find(e => e.id === req.params.id);
    event ? res.json(event) : res.status(404).json({ error: 'Not found' });
});

router.post('/', async (req, res) => {
    const events = readEvents();
    const newEvent = {
        id: `event-${Date.now()}`,
        ...req.body,
        createdAt: new Date().toISOString()
    };
    events.push(newEvent);
    writeEvents(events);
    
    await emailService.notifyNewEvent(newEvent);
    
    res.json({ success: true, event: newEvent });
});

router.put('/:id', (req, res) => {
    const events = readEvents();
    const index = events.findIndex(e => e.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });
    
    events[index] = { ...events[index], ...req.body };
    writeEvents(events);
    res.json({ success: true, event: events[index] });
});

router.delete('/:id', (req, res) => {
    const events = readEvents().filter(e => e.id !== req.params.id);
    writeEvents(events);
    res.json({ success: true });
});

module.exports = router;