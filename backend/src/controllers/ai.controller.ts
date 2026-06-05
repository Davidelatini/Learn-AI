import { Response } from 'express';
import OpenAI from 'openai';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth.middleware';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const generateSchema = z.object({
  topic: z.string().min(3, 'Argomento troppo corto'),
  level: z.enum(['Base', 'Intermedio', 'Avanzato']),
  lessonCount: z.number().int().min(1).max(15),
  language: z.enum(['Italiano', 'Inglese']),
});

export async function generateCourse(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0].message });
      return;
    }

    const { topic, level, lessonCount, language } = parsed.data;
    const lang = language === 'Italiano' ? 'in italiano' : 'in English';

    const prompt = `Sei un esperto creatore di corsi formativi professionali. Genera un corso completo ${lang} su: "${topic}".

Livello: ${level}
Numero di lezioni: ${lessonCount}

Rispondi SOLO con un oggetto JSON valido con questa struttura esatta (nessun testo fuori dal JSON):
{
  "title": "titolo del corso",
  "description": "descrizione del corso di 2-3 frasi che spiega cosa impareranno gli studenti",
  "duration": "durata stimata es: 4 ore 30 minuti",
  "level": "${level}",
  "objectives": ["obiettivo 1", "obiettivo 2", "obiettivo 3", "obiettivo 4", "obiettivo 5"],
  "lessons": [
    {
      "number": 1,
      "title": "titolo della lezione",
      "content": "contenuto formativo dettagliato con almeno 4-5 paragrafi, esempi pratici e spiegazioni approfondite",
      "quizzes": [
        {
          "question": "domanda della quiz?",
          "options": ["A) prima opzione", "B) seconda opzione", "C) terza opzione", "D) quarta opzione"],
          "answer": "A",
          "explanation": "spiegazione breve del perché questa è la risposta corretta"
        },
        {
          "question": "seconda domanda?",
          "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
          "answer": "B",
          "explanation": "..."
        },
        {
          "question": "terza domanda?",
          "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
          "answer": "C",
          "explanation": "..."
        }
      ]
    }
  ]
}

Genera esattamente ${lessonCount} lezioni. Ogni lezione deve avere esattamente 3 quiz.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    const raw = completion.choices[0].message.content ?? '{}';
    const course = JSON.parse(raw);

    res.json({ success: true, data: course });
  } catch (error: unknown) {
    console.error('AI generate error:', error);
    res.status(500).json({ success: false, error: 'Errore durante la generazione del corso' });
  }
}
