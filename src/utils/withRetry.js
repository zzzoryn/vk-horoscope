const isQuotaError = function(error) {
  const message = String(error?.message || '');
  return error?.code === 429 || /\[429\]|Quota exceeded|RATE_LIMIT/i.test(message);
};

/**
 * @param fn {() => Promise<*>}
 * @param attempts {number}
 * @param delayMs {number}
 * @param options {{ shouldRetry?: (error: Error) => boolean }}
 * @return {Promise<*>}
 */
const withRetry = async function(fn, attempts = 3, delayMs = 1000, options = {}) {
  let lastError;
  const shouldRetry = options.shouldRetry;

  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (i >= attempts - 1) {
        break;
      }

      if (shouldRetry && !shouldRetry(error)) {
        break;
      }

      const waitMs = isQuotaError(error)
        ? Math.max(delayMs, 15000) * (i + 1)
        : delayMs * (i + 1);

      console.warn('withRetry: retrying', {
        attempt: i + 1,
        waitMs,
        message: error.message
      });

      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
  }

  throw lastError;
};

module.exports = withRetry;
module.exports.isQuotaError = isQuotaError;
