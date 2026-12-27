import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;

try {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
} catch (err) {
  console.error('Firebase Auth initialization skipped:', err);
}

export const auth = authInstance;

export const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

const provider = new GoogleAuthProvider();
provider.addScope('openid');
provider.addScope('email');
provider.addScope('profile');
provider.addScope(SHEETS_SCOPE);
provider.setCustomParameters({ prompt: 'select_account' });

// In-memory cache ONLY for Google Workspace OAuth access token (never localStorage/sessionStorage)
let cachedSheetsAccessToken: string | null = null;
let isSigningIn = false;

export const initAuthListener = (
  onChange: (user: User | null, sheetsToken: string | null) => void,
) => {
  if (!authInstance) {
    onChange(null, null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, (user) => {
    if (!user) {
      cachedSheetsAccessToken = null;
      onChange(null, null);
      return;
    }
    if (!isSigningIn) {
      onChange(user, cachedSheetsAccessToken);
    }
  });
};

export const signInWithGoogle = async (): Promise<{
  user: User;
  sheetsToken: string | null;
}> => {
  if (!authInstance) {
    throw new Error('Không thể khởi tạo đăng nhập Google.');
  }
  isSigningIn = true;
  try {
    const result = await signInWithPopup(authInstance, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedSheetsAccessToken = credential?.accessToken ?? null;
    return {
      user: result.user,
      sheetsToken: cachedSheetsAccessToken,
    };
  } finally {
    isSigningIn = false;
  }
};

export const getSheetsAccessToken = (): string | null => cachedSheetsAccessToken;

export const clearSheetsAccessToken = () => {
  cachedSheetsAccessToken = null;
};

export const logOut = async () => {
  if (authInstance) {
    await signOut(authInstance);
  }
  cachedSheetsAccessToken = null;
};

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  if (!authInstance) {
    throw new Error('Bạn cần đăng nhập Google để đồng bộ dữ liệu.');
  }
  await authInstance.authStateReady();
  const user = authInstance.currentUser;
  if (!user) {
    throw new Error('Bạn cần đăng nhập Google để đồng bộ dữ liệu.');
  }
  const idToken = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${idToken}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
