function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = 3,
  delayMs = 100
): Promise<T> {
  let attempt = 0;
  let error: Error = new Error('Unknown error');

  while (attempt < retries) {
    try {
      return await fn();
    } catch (err) {
      error = err as Error;
      const statusCode = (error as any).statusCode || (error as any).response?.status;
      if (statusCode >= 500 && statusCode <= 599) { // Retry on server errors
        attempt++;
        // Exponential backoff with jitter
        const backoff = Math.pow(2, attempt) * delayMs;
        const jitter = backoff * 0.3 * Math.random();
        const waitTime = backoff + jitter;

        console.warn(`Attempt ${attempt}: Retrying in ${waitTime}ms`);
        await delay(waitTime);
      } else {
        // For other types of errors, break out of the loop and throw immediately
        break;
      }

    }
  }

  throw error;
}