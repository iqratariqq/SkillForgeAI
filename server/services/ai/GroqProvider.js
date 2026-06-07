import Groq from 'groq-sdk';
import AIProvider from './AIProvider.js';

class GroqProvider extends AIProvider {
  constructor() {
    super();
    this.client = new Groq({ apiKey: process.env.GROQ_API_KEY });
    this.model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  }

  async evaluate({ taskDescription, rubric, textContent, imageUrl }) {
    const systemPrompt = `You are an expert evaluator assessing student submissions for real-world business tasks.

SCORING RULES:
- Score each criterion on a scale of 0 to 10 (floats allowed, e.g. 7.5)
- 0 = No attempt or completely irrelevant
- 5 = Partially meets the criterion
- 10 = Fully meets or exceeds the criterion
- Be fair, consistent, and evidence-based

OUTPUT FORMAT — return valid JSON only, no markdown, no code fences, no extra text:
{
  "criterionScores": [
    { "criterionName": "exact name from rubric", "score": 7.5, "justification": "1-2 sentences max 500 chars" }
  ],
  "feedback": "2-4 sentence overall feedback summary"
}

STRICT RULES:
- One entry per criterion in the same order as the rubric
- criterionName must EXACTLY match the rubric criterion names
- Scores must be numbers 0-10 inclusive
- feedback must be 2-4 sentences
- Return ONLY the JSON object — nothing else`;

    const rubricJSON = JSON.stringify(
      rubric.map(c => ({ name: c.name, description: c.description, weight: c.weight })),
      null, 2
    );

    const userMessage = `TASK DESCRIPTION:
${taskDescription}

RUBRIC (evaluate against these criteria):
${rubricJSON}

STUDENT SUBMISSION:
${textContent || '(No text content provided)'}`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.2,
      max_tokens: 2048,
      // Groq supports JSON mode — enforces valid JSON output
      response_format: { type: 'json_object' },
    });

    const rawContent = response.choices[0]?.message?.content;
    if (!rawContent) throw new Error('Groq returned an empty response.');

    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      throw new Error(`Failed to parse Groq response as JSON: ${rawContent.slice(0, 200)}`);
    }

    if (!parsed.criterionScores || !Array.isArray(parsed.criterionScores))
      throw new Error('Groq response missing criterionScores array.');
    if (typeof parsed.feedback !== 'string')
      throw new Error('Groq response missing feedback string.');

    for (const cs of parsed.criterionScores) {
      if (typeof cs.score !== 'number' || cs.score < 0 || cs.score > 10)
        throw new Error(`Invalid score ${cs.score} for criterion "${cs.criterionName}". Must be 0-10.`);
    }

    return { criterionScores: parsed.criterionScores, feedback: parsed.feedback };
  }
}

export default GroqProvider;
