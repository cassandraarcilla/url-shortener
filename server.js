// ===== IMPORT MODULES =====
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const dns = require('dns');
const url = require('url');
const cors = require('cors');

// ===== INITIALIZE APP =====
const app = express();
const PORT = process.env.PORT || 3000;

// ===== MIDDLEWARE =====
app.use(cors());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static('public')); // serve index.html

// ===== MONGODB CONNECTION =====
mongoose.connect('mongodb://127.0.0.1:27017/urlShortener', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.log('MongoDB connection error:', err));

// ===== URL SCHEMA =====
const urlSchema = new mongoose.Schema({
  original_url: { type: String, required: true },
  short_url: { type: Number, required: true }
});
const URL = mongoose.model('URL', urlSchema);

// ===== HOME ROUTE =====
app.get('/', (req, res) => {
  res.send('URL Shortener Microservice');
});

// ===== POST ROUTE: Shorten URL =====
app.post('/api/shorturl', async (req, res) => {
  const originalUrl = req.body.url;
  const hostname = url.parse(originalUrl).hostname;

  // Validate hostname
  dns.lookup(hostname, async (err) => {
    if (err) return res.json({ error: 'invalid url' });

    // Get last short_url number
    const lastEntry = await URL.findOne().sort({ short_url: -1 });
    const shortUrl = lastEntry ? lastEntry.short_url + 1 : 1;

    // Save new URL
    const newUrl = new URL({ original_url: originalUrl, short_url: shortUrl });
    await newUrl.save();

    res.json({ original_url: originalUrl, short_url: shortUrl });
  });
});

// ===== GET ROUTE: Redirect =====
app.get('/api/shorturl/:short', async (req, res) => {
  const short = req.params.short;
  const foundUrl = await URL.findOne({ short_url: short });

  if (foundUrl) {
    res.redirect(foundUrl.original_url);
  } else {
    res.json({ error: 'No short URL found for given input' });
  }
});

// ===== START SERVER =====
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
