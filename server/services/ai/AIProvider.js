/**
 * Abstract base class for AI evaluation providers.
 * Extend this class to implement a specific AI provider (OpenAI, Anthropic, Gemini, etc.)
 */
class AIProvider {
  /**
   * Evaluate a student submission against a task rubric.
   * @param {object} payload
   * @param {string} payload.taskDescription
   * @param {Array}  payload.rubric — [{ name, description, weight }]
   * @param {string|null} payload.textContent
   * @param {string|null} payload.imageUrl — Cloudinary URL for PNG/JPG vision input
   * @returns {Promise<{ criterionScores: Array<{criterionName,score,justification}>, feedback: string }>}
   */
  async evaluate({ taskDescription, rubric, textContent, imageUrl }) {
    throw new Error('Not implemented: evaluate() must be overridden by a concrete AIProvider subclass.');
  }
}

export default AIProvider;
