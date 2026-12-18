// Access token lives in memory only. It is never written to local storage, session storage or a cookie.
// The refresh token is an httpOnly cookie that the browser sends by itself; JavaScript cannot read it.
interface Stored {
  value: string;
  expiresAt: number;
}

let current: Stored | null = null;

export const getToken = (): Stored | null => current;
export const setToken = (value: string, expiresInSeconds: number) => {
  current = { value, expiresAt: Date.now() + expiresInSeconds * 1000 };
};
export const clearToken = () => {
  current = null;
};
