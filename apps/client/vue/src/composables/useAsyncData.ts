import { onScopeDispose, readonly, shallowRef } from "vue";
import { getErrorMessage, isAbortError } from "@/lib/api";

interface UseAsyncDataOptions {
  fallbackError?: string;
}

/**
 * Owns one cancellable request lifecycle: latest-wins loading, error state,
 * result data, and abort on scope dispose (unmount or param change).
 */
export function useAsyncData<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  options: UseAsyncDataOptions = {},
) {
  const fallbackError = options.fallbackError ?? "Something went wrong";

  const data = shallowRef<T | null>(null);
  const error = shallowRef("");
  const pending = shallowRef(false);

  let controller: AbortController | null = null;

  async function load(): Promise<void> {
    controller?.abort();
    const current = new AbortController();
    controller = current;

    pending.value = true;
    error.value = "";

    try {
      const result = await loader(current.signal);
      if (!current.signal.aborted) data.value = result;
    } catch (cause) {
      if (isAbortError(cause) || current.signal.aborted) return;
      error.value = getErrorMessage(cause, fallbackError);
    } finally {
      if (!current.signal.aborted) pending.value = false;
    }
  }

  onScopeDispose(() => controller?.abort());

  return {
    data: readonly(data),
    error: readonly(error),
    pending: readonly(pending),
    load,
  };
}
