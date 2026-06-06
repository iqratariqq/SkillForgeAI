const OpenAI = require('openai');
const AIProvider = require('./AIProvider');

class OpenAIProvider extends AIProvider {
  constructor() {
    super();
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    this.model = process.env.OPENAI_MODEL || 'gpt-4o';
  }

  /**
   * Evaluate a student submission against a rubric using GPT-4o.
   */
  async evaluate({ taskDescription, rubric, textContent, imageUrl }) {
    const systemPrompt = `You are an expert evaluator assessing student submissions for real-world business tasks.

Your role is to objectively score each submission criterion by criterion based on a provided rubric.

SCORING RULES:
- Score each criterion on a scale of 0 to 10 (floats allowed, e.g. 7.5)
- 0 = No attempt or completely irrelevant
- 5 = Partially meets the criterion
- 10 = Fully meets or exceeds the criterion
- Be fair, consistent, and evidence-based in your scoring

OUTPUT FORMAT:
You MUST return valid JSON only — no extra text, no markdown, no code fences.
The exact structure is:
{
  "criterionScores": [
    {
      "criterionName": "exact criterion name from rubric",
      "score": 7.5,
      "justification": "brief justification of 1-2 sentences"
    }
  ],
  "feedback": "2-4 sentence overall feedback summary covering strengths and areas for improvement"
}

IMPORTANT:
- Include one entry per criterion in the rubric, in the same order
- criterion names must exactly match the rubric criterion names provided
- Scores must be numbers between 0 and 10 inclusive
- Justifications must not exceed 500 characters each
- feedback must be 2-4 sentences`;

    const rubricJSON = JSON.stringify(
      rubric.map((c) => ({ name: c.name, description: c.description, weight: c.weight })),
      null,
      2
    );

    let userContent = [];

    userContent.push({
      type: 'text',
      text: `TASK DESCRIPTION:\n${taskDescription}\n\nRUBRIC (criteria to evaluate against):\n${rubricJSON}\n\nSTUDENT SUBMISSION:\n${textContent || '(No text content provided)'}`,
    });

    // Add image if available (vision evaluation)
    if (imageUrl) {
      userContent.push({
        type: 'image_url',
        image_url: { url: imageUrl, detail: 'high' },
      });
    }

    const response = await this.client.chat.completions.create({
      model: this.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      temperature: 0.2, // Low temperature for consistent evaluation
      max_tokens: 2048,
    });

    const rawContent = response.choices[0]?.message?.content;
    if (!rawContent) {
      throw new Error('OpenAI returned an empty response.');
    }

    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch (e) {
      throw new Error(`Failed to parse OpenAI response as JSON: ${rawContent.slice(0, 200)}`);
    }

    if (!parsed.criterionScores || !Array.isArray(parsed.criterionScores)) {
      throw new Error('OpenAI response missing criterionScores array.');
    }
    if (typeof parsed.feedback !== 'string') {
      throw new Error('OpenAI response missing feedback string.');
    }

    // Validate each score is in range
    for (const cs of parsed.criterionScores) {
      if (typeof cs.score !== 'number' || cs.score < 0 || cs.score > 10) {
        throw new Error(`Invalid score ${cs.score} for criterion "${cs.criterionName}". Scores must be 0-10.`);
      }
    }

    return {
      criterionScores: parsed.criterionScores,
      feedback: parsed.feedback,
    };
  }
}

module.exports = OpenAIProvider;
