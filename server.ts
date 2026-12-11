import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Server configuration error: GEMINI_API_KEY is not set.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/copilot', async (req, res) => {
    try {
      const body = req.body ?? {};
      const mode = body.mode === 'intervention_plan' ? 'intervention_plan' : 'lesson_plan';
      const schoolType = body.schoolType === 'international' ? 'international' : 'cbc_private';
      const curriculumStandard = String(
        body.curriculumStandard ||
          (schoolType === 'international'
            ? 'Cambridge International (IGCSE / IB)'
            : 'Kenya CBC (MoE Competency-Based)')
      ).slice(0, 100);
      const className = String(body.className || 'Grade 8').slice(0, 60);
      const subject = String(body.subject || 'Mathematics').slice(0, 80);
      const topic = String(body.topic || '').trim().slice(0, 180);

      if (mode === 'lesson_plan' && !topic) {
        res.status(400).json({ error: 'Please enter a strand, topic, or syllabus unit first.' });
        return;
      }

      const ai = getAiClient();

      const prompt =
        mode === 'lesson_plan'
          ? schoolType === 'cbc_private'
            ? `You are a Kenyan senior curriculum facilitator following ${curriculumStandard}. Create a practical classroom lesson plan for ${className} in ${subject} covering strand/sub-strand "${topic}". Include: clear specific learning outcomes, core competencies & values, hands-on inquiry activities using locally available Kenyan resources, and a concise EE/ME/AE/BE assessment rubric plus a brief parent home-engagement tip.`
            : `You are an experienced international educator following ${curriculumStandard}. Create a structured lesson and targeted revision plan for ${className} in ${subject} on "${topic}". Include: measurable learning objectives, active inquiry & differentiation tasks, past-paper / IB criterion revision exercises, and a concise parent support note.`
          : `You are an experienced student support coordinator at a ${
              schoolType === 'cbc_private' ? 'Kenyan CBC' : 'Cambridge / IB International'
            } school (${curriculumStandard}). Draft a supportive, actionable early-warning intervention plan for learner "${String(
              body.studentName || 'Student'
            ).slice(0, 80)}" in ${className}.
Observed metrics:
- Attendance rate: ${Number(body.attendanceRate ?? 100)}% (${Number(body.absences ?? 0)} absences, ${Number(body.lates ?? 0)} lates)
- Flagged concerns: ${Array.isArray(body.reasons) ? body.reasons.slice(0, 5).join('; ') : 'Attendance & academic check-in'}
Provide concrete 2-week classroom support steps, peer/study strategies, and a warm, respectful WhatsApp/SMS message the teacher or administrator can send to the guardian (${String(body.guardianName || 'Parent').slice(0, 80)}).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              objectives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              activities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              assessmentOrNextSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              parentMessage: { type: Type.STRING },
            },
            required: [
              'title',
              'summary',
              'objectives',
              'activities',
              'assessmentOrNextSteps',
              'parentMessage',
            ],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Curriculum Copilot returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to generate curriculum plan.';
      const statusCode = message.includes('GEMINI_API_KEY') ? 500 : 502;
      res.status(statusCode).json({ error: message });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduPulse School server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
