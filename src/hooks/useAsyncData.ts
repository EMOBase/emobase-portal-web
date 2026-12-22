import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useState,
} from "react";

import useFirstMountState from "./useFirstMountState";

/**

 * Represents the state of an asynchronous data request, returned by the
 * {@link useAsyncData} hook.
 */
export interface AsyncDataState<T, E> {
  /**
   * Whether the data is still loading.
   */
  loading: boolean;
  /**
   * Whether the first request is still in flight. Unlike `loading`, this is
   * `false` when a page is only refreshing data it already has.
   */
  isInitialLoading: boolean;
  /**
   * Whether a request is in flight while previous data is still available.
   */
  isRefreshing: boolean;
  /**
   * The data if available, `undefined` if not.
   */
  data: T | undefined;
  /**
   * The error occurred during the request, if any.
   */
  error: E | undefined;
  /**
   * Aborts the request manually.
   */
  abort: (reason?: E) => void;
  /**
   * Manually updates the data.
   */
  setData: Dispatch<SetStateAction<T>>;
}

/**
 * Asynchronously loads remote data, usually used with {@link fetch} API.
 *
 * @param fn The request function, it should return a promise that resolves to
 * the data, or rejects with an error.
 * @param deps The dependencies that will trigger a new request when changed.
 * @param options.shouldRequest Additional condition to determine whether to make a
 * request, if returns `false`, the request will not be made.
 * @param options.skipFirstRender Whether to run fn on first render
 * if `true`, skip first render.
 *
 * @example
 * ```tsx
 * import { useAsyncData } from "@ayonli/react-hooks"
 *
 * export function UserComponent() {
 *     const { loading, data, error } = useAsyncData(async signal => {
 *         const res = await fetch("/api/users/me", { signal })
 *         const result = await res.json() as {
 *             success: boolean
 *             message?: string
 *             data?: {
 *                 name: string
 *                 email: string
 *             }
 *         }
 *
 *         if (result.success) {
 *             return result.data!
 *         } else {
 *             throw new Error(result.message!)
 *         }
 *     })
 *
 *     if (loading) {
 *         return <div>Loading...</div>
 *     }
 *
 *     return (
 *         <div role="user-panel">
 *             {error ? <div>Error: {(error as Error).message}</div> : null}
 *             {data && (
 *                 <div>
 *                     <h1>Name: {data.name}</h1>
 *                     <p>Email: {data.email}</p>
 *                 </div>
 *             )}
 *         </div>
 *     )
 * }
 * ```
 */
export default function useAsyncData<
  T,
  D extends unknown[] = [],
  E extends unknown = unknown,
>(
  fn: (
    signal: AbortSignal,
    deps: D,
    setData: Dispatch<SetStateAction<T>>,
  ) => Promise<T>,
  deps: D = [] as unknown as D,
  options?: {
    shouldRequest?: ((...deps: D) => boolean) | undefined;
    skipFirstRender?: boolean;
  },
): AsyncDataState<T, E> {
  const { shouldRequest, skipFirstRender = false } = options ?? {};

  const isFirstMount = useFirstMountState();

  const [state, setState] = useState({
    loading: skipFirstRender ? false : true,
    data: undefined as T | undefined,
    error: undefined as E | undefined,
    abort: (reason: E | undefined = undefined) => void reason as void,
  });
  const setData = useCallback(
    (data: SetStateAction<T>) =>
      setState((state) => {
        if (typeof data === "function") {
          data = (data as (prev: T) => T)(state.data as T);
        }

        return {
          ...state,
          loading: false,
          data,
          error: undefined,
        };
      }),
    [setState],
  );

  useEffect(() => {
    if (shouldRequest && !shouldRequest(...deps)) return;
    if (skipFirstRender && isFirstMount) return;
    const ctrl = new AbortController();
    const { signal } = ctrl;
    let cancelled = false;

    setState((state) => ({
      ...state,
      loading: true,
    }));

    fn(signal, deps, setData)
      .then((data) => {
        if (cancelled) return;
        setState((state) => ({
          ...state,
          loading: false,
          data,
          error: undefined,
        }));
      })
      .catch((err) => {
        if (cancelled) return;
        setState((state) => ({
          ...state,
          loading: false,
          error: err as E,
        }));
      });

    return () => {
      cancelled = true;
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return {
    ...state,
    isInitialLoading: state.loading && state.data === undefined,
    isRefreshing: state.loading && state.data !== undefined,
    setData,
  };
}
