require('dotenv').config();
const Sentry = require("@sentry/node");

// Initialize Sentry before importing Express or other modules
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  release: process.env.SENTRY_RELEASE || "release-health-monitor-backend@1.0.0",
  environment: process.env.SENTRY_ENVIRONMENT || "development",
  tracesSampleRate: 1.0,
  autoSessionTracking: true,
});

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory items database
let items = [
  { id: '1', title: 'Welcome Note', content: 'This is your first note. Feel free to edit or delete it!' },
  { id: '2', title: 'Sentry Monitoring', content: 'Release health metrics are being tracked!' }
];

// GET /api/items - List all items
app.get('/api/items', (req, res) => {
  res.json(items);
});

// GET /api/items/:id - Get a single item
app.get('/api/items/:id', (req, res) => {
  const item = items.find(i => i.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  res.json(item);
});

// POST /api/items - Create a new item
app.post('/api/items', (req, res) => {
  const { title, content } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }
  const newItem = {
    id: Date.now().toString(),
    title,
    content: content || ''
  };
  items.push(newItem);
  res.status(201).json(newItem);
});

// PUT /api/items/:id - Update an existing item
app.put('/api/items/:id', (req, res) => {
  const { title, content } = req.body;
  const itemIndex = items.findIndex(i => i.id === req.params.id);
  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Item not found' });
  }
  items[itemIndex] = {
    ...items[itemIndex],
    title: title !== undefined ? title : items[itemIndex].title,
    content: content !== undefined ? content : items[itemIndex].content
  };
  res.json(items[itemIndex]);
});

// DELETE /api/items/:id - Delete an item
app.delete('/api/items/:id', (req, res) => {
  const itemIndex = items.findIndex(i => i.id === req.params.id);
  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Item not found' });
  }
  items.splice(itemIndex, 1);
  res.status(204).send();
});

// GET /api/error/unhandled-async - Trigger unhandled async rejection
app.get('/api/error/unhandled-async', (req, res) => {
  Promise.reject(new Error('Intentional Backend Async Rejection!'));
  res.status(500).json({ message: 'Triggered unhandled async rejection' });
});

// Sentry error handler
Sentry.setupExpressErrorHandler(app);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend server is running on port ${PORT}`);
});
