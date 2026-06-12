const express = require('express');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(express.json());

const INGFAH_TOKEN = 'ingfah_3Qu3nJ29CtcKS9V82XBSoLBgJ2SBYt5a';

app.get('/', (req, res) => {
  res.json({
    voices: [{ name: "ingfah", language: "th-TH", gender: "female", type: "neural" }]
  });
});

app.post('/', async (req, res) => {
  try {
    const text = req.body?.text || 'สวัสดี';
    const voice = req.body?.voice || 'ingfah';

    // Call Ingfah API
    const fetch = (await import('node-fetch')).default;
    const ingfahRes = await fetch('https://speech-api.ingfah.ai/v1/cognigy/synthesize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${INGFAH_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ voice, text })
    });

    const mp3Buffer = Buffer.from(await ingfahRes.arrayBuffer());

    // Save MP3 temp file
    const tmpMp3 = `/tmp/tts_${Date.now()}.mp3`;
    const tmpWav = tmpMp3.replace('.mp3', '.wav');
    fs.writeFileSync(tmpMp3, mp3Buffer);

    // Convert MP3 -> PCM WAV 8kHz mono using ffmpeg
    execSync(`ffmpeg -y -i ${tmpMp3} -ar 8000 -ac 1 -f wav ${tmpWav} 2>/dev/null`);
    const wavBuffer = fs.readFileSync(tmpWav);

    // Cleanup
    fs.unlinkSync(tmpMp3);
    fs.unlinkSync(tmpWav);

    res.set('Content-Type', 'audio/wav');
    res.send(wavBuffer);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Ingfah proxy running on port ${PORT}`));
