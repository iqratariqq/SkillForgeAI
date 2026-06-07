import OpenAI from 'openai';
import AIProvider from './AIProvider.js';

class OpenAIProvider extends AIProvider {
  constructor() {
    super();
    this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    this.model = process.env.OPENAI_MODEL || 'gpt-4o';
  }

  async evaluate({ taskDescription, rubric, textContent, imageUrl }) {
    const systemPrompt = `You are an expert evaluator assessing student submissions for real-world business tasks.

SCORING RULES:
- Score each criterion on a scale of 0 to 10 (floats allowed, e.g. 7.5)
- 0 = No attempt or completely irrelevant
- 5 = Partially meets the criterion
- 10 = Fully meets or exceeds the criterion

OUTPUT FORMAT — return valid JSON only, no markdown, no code fences:
{
  "criterionScores": [
    { "criterionName": "exact name from rubric", "score": 7.5, "justification": "1-2 sentences max 500 chars" }
  ],
  "feedback": "2-4 sentence overall feedback summary"
}

RULES:
- One entry per criterion in the same order as the rubric
- criterionName must exactly match the rubric names
- Scores must be numbers 0-10 inclusive
- feedback must be 2-4 sentences`;

    const rubricJSON = JSON.stringify(
      rubric.map(c => ({ name: c.name, description: c.description, weight: c.weight })),
      null, 2
    );

    const userContent = [
      {
        type: 'text',
        text: `TASK DESCRIPTION:\n${taskDescription}\n\nRUBRIC:\n${rubricJSON}\n\nSTUDENT SUBMISSION:\n${textContent || '(No text content provided)'}`,
      },
    ];

    if (imageUrl) {
      userContent.push({ type: 'image_url', image_url: { url: imageUrl, detail: 'high' } });
    }

    const response = await this.client.chat.completions.create({
      model: this.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      temperature: 0.2,
      max_tokens: 2048,
    });

    const rawContent = response.choices[0]?.message?.content;
    if (!rawContent) throw new Error('OpenAI returned an empty response.');

    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      throw new Error(`Failed to parse OpenAI response as JSON: ${rawContent.slice(0, 200)}`);
    }

    if (!parsed.criterionScores || !Array.isArray(parsed.criterionScores))
      throw new Error('OpenAI response missing criterionScores array.');
    if (typeof parsed.feedback !== 'string')
      throw new Error('OpenAI response missing feedback string.');

    for (const cs of parsed.criterionScores) {
      if (typeof cs.score !== 'number' || cs.score < 0 || cs.score > 10)
        throw new Error(`Invalid score ${cs.score} for criterion "${cs.criterionName}". Scores must be 0-10.`);
    }

    return { criterionScores: parsed.criterionScores, feedback: parsed.feedback };
  }
}

export default OpenAIProvider;
