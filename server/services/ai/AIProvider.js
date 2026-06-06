/**
 * Abstract base class for AI evaluation providers.
 * Extend this class to implement a specific AI provider (OpenAI, Anthropic, etc.)
 */
class AIProvider {
  /**
   * Evaluate a student submission against a task rubric.
   *
   * @param {object} payload
   * @param {string} payload.taskDescription - The task description text
   * @param {Array}  payload.rubric - Array of { name, description, weight } criterion objects
   * @param {string|null} payload.textContent - Student's text submission
   * @param {string|null} payload.imageUrl - URL to image submission for vision models
   *
   * @returns {Promise<{
   *   criterionScores: Array<{ criterionName: string, score: number, justification: string }>,
   *   feedback: string
   * }>}
   */
  async evaluate({ taskDescription, rubric, textContent, imageUrl }) {
    throw new Error('Not implemented: evaluate() must be overridden by a concrete AIProvider subclass.');
  }
}

module.exports = AIProvider;
