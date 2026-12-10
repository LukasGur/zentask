import {useGetCurrentUserQuery, type User} from '../api/api';

/** The logged-in user. Only for components under <RequireAuth>, where a user is guaranteed. */
export function useCurrentUser(): User {
  const {data: user} = useGetCurrentUserQuery();

  if (!user) {
    throw new Error('useCurrentUser() was called outside <RequireAuth>.');
  }

  return user;
}
