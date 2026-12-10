import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type {UnknownAction} from '@reduxjs/toolkit';
import {forgetCsrfToken, getCsrfToken, prefetchCsrfToken} from './csrf';
import {getProblem} from './errors';
import type {components} from './schema';

// Types come from openapi/openapi.yaml (`npm run api:types`), so the frontend
// and the documented contract cannot drift apart silently.
export type User = components['schemas']['User'];
export type Todo = components['schemas']['Todo'];
export type Credentials = components['schemas']['LoginRequest'];
export type CreateTodoInput = components['schemas']['CreateTodoRequest'];
export type UpdateTodoInput = components['schemas']['UpdateTodoRequest'] & {key: string};

// Same-origin: Vite proxies /api to the backend, so the browser sends the
// HttpOnly session cookie by itself. No token is stored on the client.
const rawBaseQuery = fetchBaseQuery({baseUrl: '/api', credentials: 'same-origin'});

const SAFE_METHODS = ['GET', 'HEAD'];

const baseQuery: BaseQueryFn<FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  const send = async () => {
    if (SAFE_METHODS.includes((args.method ?? 'GET').toUpperCase())) {
      return rawBaseQuery(args, api, extraOptions);
    }

    let csrfToken: string;
    try {
      csrfToken = await getCsrfToken();
    } catch (error) {
      return {error: {status: 'FETCH_ERROR', error: String(error)} satisfies FetchBaseQueryError};
    }

    return rawBaseQuery(
      {...args, headers: {...args.headers, 'X-CSRF-Token': csrfToken}},
      api,
      extraOptions
    );
  };

  let result = await send();

  // The token is bound to the session, so a refused token means the session
  // changed behind our back: it expired, or another tab logged out or in.
  if (getProblem(result.error)?.code === 'csrf_token_invalid') {
    // The old token is kept until we know who is logged in. A request that
    // starts meanwhile is refused too, instead of getting a fresh token of
    // whoever owns the session now.
    const me = await rawBaseQuery({url: 'auth/me'}, api, extraOptions);

    if (me.error && me.error.status !== 401) {
      // We could not find out (server fault, no network). Change nothing.
      return result;
    }

    const actualUser = me.error ? null : (me.data as User);
    const knownUser = zentaskApi.endpoints.getCurrentUser.select()(api.getState() as never).data;
    forgetCsrfToken();

    if ((knownUser?.username ?? null) === (actualUser?.username ?? null)) {
      // Same user (or still nobody): only the token was stale. Retry once.
      result = await send();
    } else if (actualUser === null) {
      // The session expired or another tab logged out: the answer is "log in again".
      result = {error: me.error as FetchBaseQueryError};
    } else {
      // Somebody else owns the session now. Repeating the request would change
      // THEIR data, so drop everything cached and show the app for who is logged in.
      // After this request has ended: a reset aborts running requests, and the
      // caller would get an abort error instead of the reason below.
      setTimeout(() => {
        api.dispatch(zentaskApi.util.resetApiState());
        api.dispatch(setCurrentUser(actualUser));
      }, 0);

      return result;
    }
  }

  // The session ended while the app was open: show the login page.
  if (
    result.error?.status === 401 &&
    api.endpoint !== 'login' &&
    api.endpoint !== 'getCurrentUser'
  ) {
    api.dispatch(setCurrentUser(null));
  }

  return result;
};

export const zentaskApi = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['TodoList', 'Todo'],
  endpoints: (build) => ({
    /** The logged-in user, or null when nobody is logged in. */
    getCurrentUser: build.query<User | null, void>({
      async queryFn(_arg, _api, _extraOptions, fetchWithBaseQuery) {
        const result = await fetchWithBaseQuery({url: 'auth/me'});

        if (result.error?.status === 401) {
          return {data: null};
        }
        if (result.error) {
          return {error: result.error};
        }
        prefetchCsrfToken();

        return {data: result.data as User};
      },
    }),

    login: build.mutation<User, Credentials>({
      query: (body) => ({url: 'auth/login', method: 'POST', body}),
      onQueryStarted: (_arg, {dispatch, queryFulfilled}) => startSession(dispatch, queryFulfilled),
    }),

    register: build.mutation<User, Credentials>({
      query: (body) => ({url: 'auth/register', method: 'POST', body}),
      onQueryStarted: (_arg, {dispatch, queryFulfilled}) => startSession(dispatch, queryFulfilled),
    }),

    logout: build.mutation<void, void>({
      query: () => ({url: 'auth/logout', method: 'POST'}),
      async onQueryStarted(_arg, {dispatch, queryFulfilled}) {
        try {
          await queryFulfilled;
        } catch {
          return;
        }
        forgetCsrfToken();
        // Drop every cached todo of the user who just left.
        dispatch(zentaskApi.util.resetApiState());
        dispatch(setCurrentUser(null));
      },
    }),

    listTodos: build.query<Todo[], void>({
      query: () => ({url: 'todos'}),
      transformResponse: (response: components['schemas']['TodoList']) => response.items,
      providesTags: ['TodoList'],
    }),

    getTodo: build.query<Todo, string>({
      query: (key) => ({url: `todos/${encodeURIComponent(key)}`}),
      providesTags: (_result, _error, key) => [{type: 'Todo', id: key}],
    }),

    createTodo: build.mutation<Todo, CreateTodoInput>({
      query: (body) => ({url: 'todos', method: 'POST', body}),
      invalidatesTags: ['TodoList'],
    }),

    updateTodo: build.mutation<Todo, UpdateTodoInput>({
      query: ({key, ...body}) => ({
        url: `todos/${encodeURIComponent(key)}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, {key}) => ['TodoList', {type: 'Todo', id: key}],
      // Ticking a checkbox must feel instant: show the new state at once and
      // take it back if the server refuses. The refetch above then confirms it.
      async onQueryStarted({key, completed}, {dispatch, queryFulfilled}) {
        if (typeof completed !== 'boolean') {
          return;
        }

        const patches = [
          dispatch(
            zentaskApi.util.updateQueryData('listTodos', undefined, (todos) => {
              const todo = todos.find((candidate) => candidate.key === key);
              if (todo) {
                todo.completed = completed;
              }
            })
          ),
          dispatch(
            zentaskApi.util.updateQueryData('getTodo', key, (todo) => {
              todo.completed = completed;
            })
          ),
        ];

        try {
          await queryFulfilled;
        } catch {
          patches.forEach((patch) => patch.undo());
        }
      },
    }),

    deleteTodo: build.mutation<void, string>({
      query: (key) => ({url: `todos/${encodeURIComponent(key)}`, method: 'DELETE'}),
      // The todo itself too: without it the deleted todo would stay cached for a
      // minute and the browser's Back button would show it again.
      invalidatesTags: (_result, _error, key) => ['TodoList', {type: 'Todo', id: key}],
    }),
  }),
});

/** Writes the answer of "who is logged in" into the cache, without a request. */
function setCurrentUser(user: User | null) {
  return zentaskApi.util.upsertQueryEntries([
    {endpointName: 'getCurrentUser', arg: undefined, value: user},
  ]);
}

/** After login or register: new CSRF token, empty cache, and the user is known without another request. */
async function startSession(
  dispatch: (action: UnknownAction) => unknown,
  queryFulfilled: Promise<{data: User}>
) {
  try {
    const {data: user} = await queryFulfilled;
    forgetCsrfToken();
    prefetchCsrfToken();
    dispatch(zentaskApi.util.resetApiState());
    dispatch(setCurrentUser(user));
  } catch {
    // The page that called the mutation shows the error.
  }
}

export const {
  useGetCurrentUserQuery,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useListTodosQuery,
  useGetTodoQuery,
  useCreateTodoMutation,
  useUpdateTodoMutation,
  useDeleteTodoMutation,
} = zentaskApi;
