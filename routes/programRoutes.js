const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const emailService = require('../services/emailService');

const programsFile = path.join(__dirname, '../data/programs.json');

function readPrograms() {
    try { return JSON.parse(fs.readFileSync(programsFile, 'utf8')); }
    catch { return []; }
}

function writePrograms(data) {
    fs.writeFileSync(programsFile, JSON.stringify(data, null, 2));
}

router.get('/', (req, res) => {
    const programs = readPrograms();
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    res.json(limit ? programs.slice(0, limit) : programs);
});

router.get('/:id', (req, res) => {
    const program = readPrograms().find(p => p.id === req.params.id);
    program ? res.json(program) : res.status(404).json({ error: 'Not found' });
});

router.post('/', async (req, res) => {
    const programs = readPrograms();
    const newProgram = {
        id: `program-${Date.now()}`,
        ...req.body,
        createdAt: new Date().toISOString()
    };
    programs.push(newProgram);
    writePrograms(programs);
    
    await emailService.notifyNewProgram(newProgram);
    
    res.json({ success: true, program: newProgram });
});

router.put('/:id', (req, res) => {
    const programs = readPrograms();
    const index = programs.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });
    
    programs[index] = { ...programs[index], ...req.body };
    writePrograms(programs);
    res.json({ success: true, program: programs[index] });
});

router.delete('/:id', (req, res) => {
    const programs = readPrograms().filter(p => p.id !== req.params.id);
    writePrograms(programs);
    res.json({ success: true });
});

module.exports = router;