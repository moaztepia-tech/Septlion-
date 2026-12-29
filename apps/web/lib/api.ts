/** A failed connection reaches the buyer in plain words, not as the browser's «Failed to fetch». */
export const OFFLINE = 'تعذر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.';
const net = (url: string, init?: RequestInit) => fetch(url, init).catch(e => {throw e instanceof TypeError ? new Error(OFFLINE) : e;});
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
const SESSION_KEY = 'septlion_session';
const PHONE_CHALLENGE_KEY = 'septlion_phone_challenge';
const SIGN_IN_REQUIRED = 'انتهت جلسة الدخول. سجل الدخول مجددًا للمتابعة.';
const SESSION_CHANGED = 'تغيرت جلسة الدخول. أعد المحاولة من الحساب الحالي.';

export type Session = {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in?: number;
  user?: { id: string; email?: string };
};
type StoredSession = Session & { session_key: string };
let refreshing: { key: string; promise: Promise<string> } | null = null;

const headers = (token?: string) => ({
  'Content-Type': 'application/json', apikey: SUPABASE_KEY,
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});
function configured() {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('إعدادات تسجيل الدخول غير متاحة. حاول لاحقًا.');
}
function tokenExpiry(token: string): number | undefined {
  // Expiry is only a refresh hint; Supabase validates the JWT on every request.
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')));
    return typeof exp === 'number' && Number.isFinite(exp) ? exp : undefined;
  } catch { return undefined; }
}
function readSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  const storage = window.localStorage;
  try {
    const saved = JSON.parse(storage.getItem(SESSION_KEY) || 'null');
    if (saved && typeof saved.access_token === 'string' && typeof saved.refresh_token === 'string' && typeof saved.session_key === 'string') return saved;
  } catch { /* Read older clients' keys below. */ }
  const access_token = storage.getItem('septlion_access') || '';
  const refresh_token = storage.getItem('septlion_refresh') || '';
  return access_token || refresh_token
    ? { access_token, refresh_token, expires_at: tokenExpiry(access_token), session_key: `legacy:${access_token || refresh_token}` }
    : null;
}
function storeSession(s: Session, key: string) {
  if (!s?.access_token || !s?.refresh_token) throw new Error('تعذر قراءة جلسة الدخول. حاول مجددًا.');
  const expires_at = s.expires_at ?? tokenExpiry(s.access_token)
    ?? (s.expires_in ? Math.floor(Date.now() / 1000) + s.expires_in : undefined);
  const saved: StoredSession = { ...s, expires_at, session_key: key };
  // One atomic record keeps the token pair consistent between tabs. Mirror the
  // previous keys so already-open clients survive the deployment.
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(saved));
  window.localStorage.setItem('septlion_access', s.access_token);
  window.localStorage.setItem('septlion_refresh', s.refresh_token);
}
function needsRefresh(s: StoredSession) {
  const expiry = s.expires_at ?? tokenExpiry(s.access_token);
  return !s.access_token || (expiry !== undefined && expiry <= Math.floor(Date.now() / 1000) + 60);
}
function currentSession(expectedKey: string): StoredSession {
  const current = readSession();
  if (!current) throw new Error(SIGN_IN_REQUIRED);
  if (current.session_key !== expectedKey) throw new Error(SESSION_CHANGED);
  return current;
}
function unchanged(s: StoredSession) {
  const current = readSession();
  return current?.session_key === s.session_key && current.access_token === s.access_token && current.refresh_token === s.refresh_token;
}
function clearRejected(s: StoredSession) { if (unchanged(s)) clearSession(); }
async function responseBody(r: Response): Promise<any> { return r.json().catch(() => null); }
// The Auth server answers in English; a visitor reads our own words instead.
function message(b: any, fallback: string) { const text = b?.error_description || b?.msg || b?.message || b?.error; return typeof text === 'string' && /[\u0600-\u06FF]/.test(text) ? text : fallback; }

async function refreshSession(expected: StoredSession, rejectedToken?: string): Promise<string> {
  if (refreshing?.key === expected.session_key) return refreshing.promise;
  const run = async () => {
    const current = currentSession(expected.session_key);
    if (!needsRefresh(current) && (!rejectedToken || current.access_token !== rejectedToken)) return current.access_token;
    if (!current.refresh_token) { clearRejected(current); throw new Error(SIGN_IN_REQUIRED); }
    const r = await net(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST', headers: headers(), body: JSON.stringify({ refresh_token: current.refresh_token }),
    });
    const b = await responseBody(r);
    // A late response must not undo logout or overwrite a newer sign-in.
    if (!unchanged(current)) throw new Error(SESSION_CHANGED);
    if (!r.ok) {
      if ([400, 401, 403].includes(r.status)) { clearRejected(current); throw new Error(SIGN_IN_REQUIRED); }
      throw new Error(message(b, 'تعذر تجديد جلسة الدخول مؤقتًا. حاول مجددًا.'));
    }
    storeSession(b, current.session_key);
    return b.access_token as string;
  };
  // Web Locks serialize rotation across tabs. The promise also deduplicates
  // requests within this tab on browsers without Web Locks.
  const promise: Promise<string> = (async () => {
    if (typeof navigator !== 'undefined' && navigator.locks) return await navigator.locks.request('septlion-auth-refresh', run);
    return run();
  })();
  const pending = { key: expected.session_key, promise };
  refreshing = pending;
  try { return await promise; } finally { if (refreshing === pending) refreshing = null; }
}

export async function signIn(email: string, password: string): Promise<Session> {
  configured();
  const r = await net(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ email, password }),
  });
  const b = await responseBody(r);
  if (!r.ok) throw new Error(message(b, r.status === 400 ? 'البريد أو كلمة المرور غير صحيحة. يمكنك الدخول برمز على بريدك دون كلمة مرور.' : 'تعذر تسجيل الدخول'));
  saveSession(b); return b;
}
export async function signUp(email: string, password: string): Promise<any> {
  configured();
  const r = await net(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ email, password, data: { source: 'septlion-platform' } }),
  });
  const b = await responseBody(r);
  if (!r.ok) throw new Error(message(b, 'تعذر إنشاء الحساب'));
  if (b?.access_token) saveSession(b); return b;
}
export async function edge<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  configured();
  const initial = readSession();
  if (!initial) throw new Error('يلزم تسجيل الدخول');
  let token = needsRefresh(initial) ? await refreshSession(initial) : initial.access_token;
  const request = () => {
    currentSession(initial.session_key);
    return net(`${SUPABASE_URL}/functions/v1/trade-api`, {
      method: 'POST', headers: headers(token), body: JSON.stringify({ ...payload, action }),
    });
  };
  let r = await request();
  let b = await responseBody(r);
  // trade-api rejects authentication before entering action handlers, so a 401
  // can be retried once. Never replay a business error, rate limit, or 5xx.
  if (r.status === 401) {
    token = await refreshSession(initial, token);
    r = await request(); b = await responseBody(r);
    if (r.status === 401) {
      const rejected = currentSession(initial.session_key);
      if (rejected.access_token === token) clearRejected(rejected);
      throw new Error(SIGN_IN_REQUIRED);
    }
  }
  if (!r.ok) throw new Error(message(b, 'تعذر تنفيذ الطلب'));
  if (b === null) throw new Error('تعذر قراءة نتيجة الطلب.');
  return b as T;
}
// Signed-in call to a Postgres function (the function itself checks who may run it).
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  configured();
  const initial = readSession();
  if (!initial) throw new Error('يلزم تسجيل الدخول');
  let token = needsRefresh(initial) ? await refreshSession(initial) : initial.access_token;
  const request = () => net(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {method: 'POST', headers: headers(token), body: JSON.stringify(args)});
  let r = await request();
  if (r.status === 401) { token = await refreshSession(initial, token); r = await request(); }
  const b = await responseBody(r);
  if (r.status === 401) throw new Error(SIGN_IN_REQUIRED);
  if (!r.ok) throw new Error(message(b, 'تعذر الحفظ'));
  return b as T;
}
// Public Edge Function call without a session (e.g. optional composer guidance).
export function publicFunction(name: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<Response> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return Promise.reject(new Error('Supabase is not configured'));
  return net(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: 'POST', mode: 'cors', cache: 'no-store', signal,
    headers: {'Content-Type': 'application/json', apikey: SUPABASE_KEY},
    body: JSON.stringify(body),
  });
}
export function saveSession(s: Session) { storeSession(s, crypto.randomUUID());window.localStorage.removeItem(PHONE_CHALLENGE_KEY); }
export function accessToken() { return readSession()?.access_token || null; }
export function clearSession() {
  if (typeof window === 'undefined') return;
  for (const key of [SESSION_KEY, 'septlion_access', 'septlion_refresh', PHONE_CHALLENGE_KEY]) window.localStorage.removeItem(key);
}
export function hasSession() { const s = readSession(); return Boolean(s?.access_token || s?.refresh_token); }
// Only scopes local UI drafts. The API independently verifies organization access.
export function sessionUserId() { return readSession()?.user?.id; }

export type PhoneChallenge = {phone:string; type:'sms'|'phone_change'; sessionKey:string|null; nonce:string};
function phoneNumber(value:string) {
 const digits=value.replace(/[٠-٩]/g,n=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(n))).replace(/[\s()-]/g,'');
 if(!/^\+[1-9]\d{7,14}$/.test(digits))throw new Error('أدخل رقم واتساب مع رمز الدولة.');
 return digits;
}
async function authUserRequest(method:'GET'|'PUT', body?:Record<string,unknown>) {
 configured();const initial=readSession();if(!initial)throw new Error(SIGN_IN_REQUIRED);
 let token=needsRefresh(initial)?await refreshSession(initial):initial.access_token;
 const send=()=>net(`${SUPABASE_URL}/auth/v1/user`,{method,headers:headers(token),...(body?{body:JSON.stringify(body)}:{})});
 let r=await send();let b=await responseBody(r);
 currentSession(initial.session_key);
 if(r.status===401){token=await refreshSession(initial,token);r=await send();b=await responseBody(r);currentSession(initial.session_key);}
 if(!r.ok)throw new Error(message(b,'تعذر التحقق من رقم التواصل.'));
 return b;
}
export async function verifiedPhone():Promise<string|null> {
 if(!hasSession())return null;
 const user=await authUserRequest('GET');
 return user?.phone_confirmed_at&&typeof user.phone==='string'&&/^[1-9]\d{7,14}$/.test(user.phone.replace(/^\+/,''))?'+'+user.phone.replace(/^\+/,''):null;
}
export async function requestPhoneVerification(value:string):Promise<PhoneChallenge> {
 configured();const phone=phoneNumber(value),initial=readSession(),nonce=crypto.randomUUID();
 window.localStorage.setItem(PHONE_CHALLENGE_KEY,nonce);
 const currentChallenge=()=>{if(window.localStorage.getItem(PHONE_CHALLENGE_KEY)!==nonce)throw new Error(SESSION_CHANGED)};
 if(initial){await authUserRequest('PUT',{phone,channel:'whatsapp'});currentChallenge();return{phone,type:'phone_change',sessionKey:initial.session_key,nonce};}
 const r=await net(`${SUPABASE_URL}/auth/v1/otp`,{method:'POST',headers:headers(),body:JSON.stringify({phone,channel:'whatsapp',create_user:true})});
 const b=await responseBody(r);
 currentChallenge();if(readSession())throw new Error(SESSION_CHANGED);
 if(!r.ok)throw new Error(message(b,'تعذر إرسال رمز واتساب. احتفظ بمسودتك وحاول لاحقًا.'));
 return{phone,type:'sms',sessionKey:null,nonce};
}
export async function confirmPhoneVerification(challenge:PhoneChallenge,code:string):Promise<string> {
 configured();const phone=phoneNumber(challenge.phone);
 if(!/^\d{6,10}$/.test(code))throw new Error('أدخل رمز التحقق كما وصلك.');
 const before=readSession();
 if(window.localStorage.getItem(PHONE_CHALLENGE_KEY)!==challenge.nonce)throw new Error(SESSION_CHANGED);
 if((before?.session_key||null)!==challenge.sessionKey)throw new Error(SESSION_CHANGED);
 const r=await net(`${SUPABASE_URL}/auth/v1/verify`,{method:'POST',headers:headers(before?.access_token),body:JSON.stringify({phone,token:code,type:challenge.type})});
 const b=await responseBody(r);
 const current=readSession();if(window.localStorage.getItem(PHONE_CHALLENGE_KEY)!==challenge.nonce)throw new Error(SESSION_CHANGED);if((current?.session_key||null)!==challenge.sessionKey)throw new Error(SESSION_CHANGED);
 if(!r.ok)throw new Error(message(b,'الرمز غير صحيح أو انتهت صلاحيته.'));
 const user=b?.user;
 if(!user?.phone_confirmed_at||'+'+String(user.phone||'').replace(/^\+/,'')!==phone)throw new Error('لم يؤكد الخادم ملكية الرقم. أعد المحاولة.');
 if(before?.user?.id&&user.id!==before.user.id)throw new Error(SESSION_CHANGED);
 if(b.access_token&&b.refresh_token){storeSession(b,before?.session_key||crypto.randomUUID());}
 else if(!before)throw new Error('تعذر إنشاء جلسة رقم التواصل.');
 const verified=await verifiedPhone();if(verified!==phone)throw new Error('تعذر تأكيد الرقم الحالي.');window.localStorage.removeItem(PHONE_CHALLENGE_KEY);return verified;
}

// Send first, confirm later: a buyer without a session gets a guest (anonymous) Auth session,
// so the request can be sent at once. Confirming an email later links it to this same guest.
export async function ensureGuestSession():Promise<void> {
 if(hasSession())return;
 configured();
 const r=await net(`${SUPABASE_URL}/auth/v1/signup`,{method:'POST',headers:headers(),body:JSON.stringify({data:{}})});
 const b=await responseBody(r);
 if(!r.ok||!b?.access_token||!b?.refresh_token||b?.user?.is_anonymous!==true)throw new Error(message(b,'تعذر إرسال الطلب الآن. مسودتك محفوظة؛ حاول بعد قليل.'));
 storeSession(b,crypto.randomUUID());
}

export type EmailChallenge = {email:string; type:'email'|'email_change'; sessionKey:string|null; nonce:string};
function emailAddress(value:string) {
 const email=value.trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw new Error('أدخل بريدًا إلكترونيًا صحيحًا.');
 return email;
}
const confirmedEmail=(user:any)=>user?.email_confirmed_at&&typeof user.email==='string'&&Number.isFinite(Date.parse(user.email_confirmed_at))?user.email.toLowerCase():null;
/** Whether the signed-in person confirmed an email or a phone; null without a session. A guest session is false. */
export async function contactConfirmed():Promise<boolean|null> {
 if(!hasSession())return null;
 const user=await authUserRequest('GET');
 return Boolean(user?.email_confirmed_at||user?.phone_confirmed_at);
}
export async function verifiedEmail():Promise<string|null> {
 if(!hasSession())return null;
 return confirmedEmail(await authUserRequest('GET'));
}
// Free verification: Supabase Auth emails a one-time code. Only the Auth server's
// confirmed user is evidence; the UI never marks an address as verified by itself.
export async function requestEmailVerification(value:string):Promise<EmailChallenge> {
 configured();const email=emailAddress(value),initial=readSession(),nonce=crypto.randomUUID();
 window.localStorage.setItem(PHONE_CHALLENGE_KEY,nonce);
 const currentChallenge=()=>{if(window.localStorage.getItem(PHONE_CHALLENGE_KEY)!==nonce)throw new Error(SESSION_CHANGED)};
 if(initial){await authUserRequest('PUT',{email});currentChallenge();return{email,type:'email_change',sessionKey:initial.session_key,nonce};}
 const r=await net(`${SUPABASE_URL}/auth/v1/otp`,{method:'POST',headers:headers(),body:JSON.stringify({email,create_user:true})});
 const b=await responseBody(r);
 currentChallenge();if(readSession())throw new Error(SESSION_CHANGED);
 if(!r.ok)throw new Error(message(b,'تعذر إرسال رمز التحقق إلى بريدك. مسودتك محفوظة؛ حاول لاحقًا.'));
 return{email,type:'email',sessionKey:null,nonce};
}
export async function confirmEmailVerification(challenge:EmailChallenge,code:string):Promise<string> {
 configured();const email=emailAddress(challenge.email);
 if(!/^\d{6,10}$/.test(code))throw new Error('أدخل رمز التحقق كما وصلك.');
 const before=readSession();
 if(window.localStorage.getItem(PHONE_CHALLENGE_KEY)!==challenge.nonce)throw new Error(SESSION_CHANGED);
 if((before?.session_key||null)!==challenge.sessionKey)throw new Error(SESSION_CHANGED);
 const r=await net(`${SUPABASE_URL}/auth/v1/verify`,{method:'POST',headers:headers(before?.access_token),body:JSON.stringify({email,token:code,type:challenge.type})});
 const b=await responseBody(r);
 const current=readSession();if(window.localStorage.getItem(PHONE_CHALLENGE_KEY)!==challenge.nonce)throw new Error(SESSION_CHANGED);if((current?.session_key||null)!==challenge.sessionKey)throw new Error(SESSION_CHANGED);
 if(!r.ok)throw new Error(message(b,'الرمز غير صحيح أو انتهت صلاحيته.'));
 const user=b?.user;
 if(confirmedEmail(user)!==email)throw new Error('لم يؤكد الخادم البريد الإلكتروني. أعد المحاولة.');
 if(before?.user?.id&&user.id!==before.user.id)throw new Error(SESSION_CHANGED);
 if(b.access_token&&b.refresh_token){storeSession(b,before?.session_key||crypto.randomUUID());}
 else if(!before)throw new Error('تعذر إنشاء جلسة الدخول.');
 const verified=await verifiedEmail();if(verified!==email)throw new Error('تعذر تأكيد البريد الحالي.');window.localStorage.removeItem(PHONE_CHALLENGE_KEY);return verified;
}
