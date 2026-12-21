/**
 * The one place that names a Groq model.
 *
 * The name used to be written out at each call. When Groq retired it, mock
 * interviews and resume import stopped working and there were four strings to
 * find. Providers retire models a few times a year, so it is also an
 * environment variable: the next one can be replaced without a deploy.
 */
export const groqConfig = {
    chatUrl: 'https://api.groq.com/openai/v1/chat/completions',
    // Getters, because imports are evaluated before dotenv has always run.
    get apiKey() { return process.env.GROQ_API_KEY; },
    get model() { return process.env.GROQ_MODEL || 'openai/gpt-oss-120b'; },
    // Groq meters each model separately, so a second one is spare capacity
    // when the first has hit its per-minute limit.
    get fallbackModel() { return process.env.GROQ_FALLBACK_MODEL || 'openai/gpt-oss-20b'; },
};

/**
 * Options only some models accept.
 *
 * The gpt-oss models think before answering and that thinking is spent from
 * max_tokens, so left at the default a long think can cut the answer short.
 */
export const groqOptions = (model) =>
    (model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {});
