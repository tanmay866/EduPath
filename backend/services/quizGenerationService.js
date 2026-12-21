import axios from 'axios';
import { groqConfig, groqOptions } from '../config/groqConfig.js';
import { createQuizPrompt, validateQuestionStructure } from '../utils/promptTemplates.js';

const MAX_ATTEMPTS = 3;
const REQUEST_TIMEOUT_MS = 60000;

// Groq counts max_tokens against the per-minute limit whether or not it is
// used, so asking for the ceiling every time would halve how many quizzes fit
// in a minute. Sized to the quiz instead, with room for the model's thinking.
const BASE_TOKENS = 1500;
const TOKENS_PER_QUESTION = 220;
const MAX_TOKENS = 7000;

const isRateLimit = (error) => error?.response?.status === 429;

class QuizGenerationService {
    /**
     * Generate quiz questions
     * @param {Object} params - Quiz generation parameters
     * @param {string} params.topic - Topic name (e.g., "React", "Node.js")
     * @param {string} params.difficulty - beginner | intermediate | advanced
     * @param {string} params.experienceLevel - beginner | intermediate | advanced
     * @param {number} params.questionCount - Number of questions to generate
     * @param {string} params.basePrompt - Admin house-style line from platform settings
     * @returns {Promise<Array>} Array of generated questions
     */
    async generateQuizQuestions({ topic, difficulty, experienceLevel, questionCount = 10, basePrompt = '' }) {
        const prompt = createQuizPrompt({ topic, difficulty, experienceLevel, questionCount, basePrompt });
        const maxTokens = Math.min(BASE_TOKENS + questionCount * TOKENS_PER_QUESTION, MAX_TOKENS);

        try {
            // Validation runs inside the retry loop, so a bad set (e.g. two
            // options marked correct) gets the same second chance as a parse
            // or API failure instead of failing the whole request.
            const questions = await this.generateWithRetry(prompt, maxTokens);
            console.log(`✅ Generated ${questions.length} questions on ${topic}`);
            return questions;
        } catch (error) {
            console.error('❌ Error generating quiz questions:', error.message);

            if (isRateLimit(error)) {
                throw Object.assign(
                    new Error('The quiz generator is busy right now. Please try again in a minute.'),
                    { statusCode: 503 }
                );
            }
            throw new Error(`Failed to generate quiz questions: ${error.message}`);
        }
    }

    /** One request to the model: returns a validated set or throws. */
    async requestQuestions(model, prompt, maxTokens) {
        const response = await axios.post(
            groqConfig.chatUrl,
            {
                model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: maxTokens,
                response_format: { type: 'json_object' },
                ...groqOptions(model),
            },
            {
                headers: {
                    Authorization: `Bearer ${groqConfig.apiKey}`,
                    'Content-Type': 'application/json',
                },
                timeout: REQUEST_TIMEOUT_MS,
            }
        );

        const content = response.data?.choices?.[0]?.message?.content;
        if (!content) throw new Error('The model returned an empty response');

        const questions = this.parseResponse(content);
        const validationErrors = validateQuestionStructure(questions);
        if (validationErrors.length > 0) {
            throw new Error(`Generated questions failed validation: ${validationErrors.join(', ')}`);
        }
        return questions;
    }

    async generateWithRetry(prompt, maxTokens) {
        if (!groqConfig.apiKey) throw new Error('GROQ_API_KEY is not configured');

        let model = groqConfig.model;
        let lastError;

        for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            try {
                return await this.requestQuestions(model, prompt, maxTokens);
            } catch (error) {
                lastError = error;
                console.error(`❌ Attempt ${attempt} (${model}) failed:`, error.response?.data || error.message);
                if (attempt === MAX_ATTEMPTS) break;

                // The fallback has its own quota, so there is nothing to wait
                // for the first time a limit is hit.
                if (isRateLimit(error) && model !== groqConfig.fallbackModel) {
                    model = groqConfig.fallbackModel;
                    continue;
                }
                await this.wait(2 ** attempt * 1000);
            }
        }

        throw lastError;
    }

    wait(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    /**
     * Parse the model's reply and extract questions
     */
    parseResponse(responseText) {
        try {
            // Remove markdown code blocks if present
            let cleanedText = responseText.trim();

            // Remove ```json and ``` markers
            cleanedText = cleanedText.replace(/^```json?\s*/i, '');
            cleanedText = cleanedText.replace(/```\s*$/, '');

            // Remove any leading/trailing whitespace
            cleanedText = cleanedText.trim();

            // The model occasionally opens a string with ' instead of " —
            // usually when a value needs to contain a literal " and it
            // switches delimiter rather than escaping. JSON.parse rejects
            // that outright, so normalize single-quoted strings to
            // double-quoted ones before the truncation repair runs.
            cleanedText = this.normalizeQuotes(cleanedText);

            // Try to fix common JSON truncation issues
            cleanedText = this.attemptJsonRepair(cleanedText);

            // Parse JSON
            const parsed = JSON.parse(cleanedText);

            // Extract questions array
            const questions = parsed.questions || parsed;

            if (!Array.isArray(questions)) {
                throw new Error('Response does not contain a valid questions array');
            }

            return questions;

        } catch (error) {
            console.error('❌ JSON Parse Error:', error.message);
            console.error('📄 Response text:', responseText.substring(0, 500));
            throw new Error(`Failed to parse the generated questions: ${error.message}`);
        }
    }

    /**
     * Rewrite single-quote-delimited strings as double-quote-delimited ones
     * so JSON.parse accepts them. Walks the text character by character
     * rather than using a regex, tracking whether the cursor is inside a
     * double-quoted string, a single-quoted string, or neither — a regex
     * can't tell "it's" (an apostrophe inside a valid double-quoted string,
     * which must be left alone) from a string the model opened with ' (which
     * must be converted), but a linear scan can.
     */
    normalizeQuotes(text) {
        let result = '';
        let state = 'outside'; // 'outside' | 'double' | 'single'

        for (let i = 0; i < text.length; i++) {
            const ch = text[i];

            if (state === 'outside') {
                if (ch === '"') {
                    state = 'double';
                    result += ch;
                } else if (ch === "'") {
                    state = 'single';
                    result += '"'; // opening delimiter, converted
                } else {
                    result += ch;
                }
                continue;
            }

            if (state === 'double') {
                if (ch === '\\' && i + 1 < text.length) {
                    result += ch + text[i + 1];
                    i += 1;
                } else if (ch === '"') {
                    state = 'outside';
                    result += ch;
                } else {
                    result += ch;
                }
                continue;
            }

            // state === 'single'
            if (ch === '\\' && i + 1 < text.length) {
                const next = text[i + 1];
                // An escaped ' is just a literal quote once the delimiter is
                // ", so drop the now-unnecessary escape rather than keep it.
                result += next === "'" ? "'" : ch + next;
                i += 1;
            } else if (ch === '"') {
                // A literal " inside what is becoming a "-delimited string
                // has to be escaped, or it would prematurely close it.
                result += '\\"';
            } else if (ch === "'") {
                state = 'outside';
                result += '"'; // closing delimiter, converted
            } else {
                result += ch;
            }
        }

        return result;
    }

    /**
     * Attempt to repair truncated JSON by closing unclosed structures
     */
    attemptJsonRepair(jsonString) {
        // Check if JSON is already valid
        try {
            JSON.parse(jsonString);
            return jsonString; // Already valid, return as is
        } catch (e) {
            // JSON is invalid, attempt repair
        }

        let repaired = jsonString;

        // Count open/close brackets and braces
        const openBraces = (repaired.match(/{/g) || []).length;
        const closeBraces = (repaired.match(/}/g) || []).length;
        const openBrackets = (repaired.match(/\[/g) || []).length;
        const closeBrackets = (repaired.match(/]/g) || []).length;
        const openQuotes = (repaired.match(/"/g) || []).length;

        // If we have an odd number of quotes, the string was truncated mid-string
        if (openQuotes % 2 !== 0) {
            // Find the last complete object by finding the last complete question
            const lastCompleteMatch = repaired.lastIndexOf('"explanation"');
            if (lastCompleteMatch !== -1) {
                // Find the closing brace of this explanation
                let braceCount = 0;
                let foundStart = false;
                let cutoffPoint = lastCompleteMatch;

                for (let i = lastCompleteMatch; i < repaired.length; i++) {
                    if (repaired[i] === '{') {
                        foundStart = true;
                        braceCount++;
                    } else if (repaired[i] === '}') {
                        braceCount--;
                        if (foundStart && braceCount === 0) {
                            cutoffPoint = i + 1;
                            break;
                        }
                    }
                }

                // Cut off incomplete content after last complete question
                repaired = repaired.substring(0, cutoffPoint);
            } else {
                // Remove the incomplete string
                repaired = repaired.substring(0, repaired.lastIndexOf('"'));
            }
        }

        // Close any unclosed arrays
        for (let i = 0; i < openBrackets - closeBrackets; i++) {
            repaired += ']';
        }

        // Close any unclosed objects
        for (let i = 0; i < openBraces - closeBraces; i++) {
            repaired += '}';
        }

        console.log('🔧 Attempted JSON repair');
        return repaired;
    }
}

// Export singleton instance
export default new QuizGenerationService();
