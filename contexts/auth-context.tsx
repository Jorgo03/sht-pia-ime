import { Provider, Session, User } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';

import { isRunningInExpoGo } from 'expo';
// Internal re-export, the same one expo-linking and expo-asset use: the
// address the running bundle was really loaded from.
import { getBundleOrigin } from 'expo/internal/bundle-origin';

import { signInWithAppleNative } from '@/lib/apple-auth';
import { forgetDevice } from '@/lib/push';
import { supabase } from '@/lib/supabase';
// Same classifier the web AuthContext uses, imported rather than re-written:
// it is a pure function with no imports of its own, so it costs the mobile
// bundle nothing, and a mirrored copy would be free to drift. Mobile already
// reaches into src/ this way for the shared locale JSON (see i18n/index.ts).
// Its 8 unit tests in tests/authEvents.test.mjs now cover both apps.
import { classifyAuthEvent } from '../src/lib/authEvents.js';
// Shared with web the same way (tests/signOut.test.mjs).
import { signOutOfDevice } from '../src/lib/signOut.js';
import { expoGoCallback, isAllowedRelayTarget } from '../src/lib/oauthRelay.js';
import { oauthQueryParams } from '@/src/features/auth/lib/oauthOptions';
import {
  createLoginThrottle,
  isWrongPassword,
  THROTTLE_STORAGE_KEY,
  tooManyAttemptsError,
} from '@/src/features/auth/lib/loginThrottle';
import {
  changePassword as changePasswordOnServer,
  signOutOtherDevices,
  type ChangePasswordResult,
} from '@/src/features/auth/lib/password';
import {
  existingAccountError,
  isExistingAccount,
  isUnverifiedEmailUser,
} from '@/src/features/auth/lib/signupCode';
import { debugWarn } from '@/lib/debug';

// Dismisses a lingering auth session left over from a previous attempt (a
// reload mid-flow, a backgrounded browser). Documented as required for
// expo-auth-session flows; a no-op when there is nothing pending.
WebBrowser.maybeCompleteAuthSession();

/** Hard ceiling on how long anything may hold the splash screen. */
const AUTH_INIT_TIMEOUT_MS = 8000;

/**
 * How long the first paint may wait on the profile fetch.
 *
 * The profile is not needed to render the first screen — only the session is.
 * Waiting on it unbounded is what let a slow or half-open connection hold the
 * splash screen open forever: supabase-js puts no timeout on a query, so a
 * stalled socket never rejects, `setLoading(false)` never ran, and the app
 * simply never opened. That failed on exactly the phones and networks the
 * developer's own device never reproduced.
 *
 * On timeout the app renders signed-in with `profile: null` and the fetch is
 * left running — whatever it eventually returns is still applied.
 */
const PROFILE_FETCH_TIMEOUT_MS = 4000;

/**
 * Resolves with `timedOut` if `promise` has not settled within `ms`.
 *
 * Deliberately never rejects: every caller here wants "carry on without it",
 * not an error path.
 */
const timedOut = Symbol('timedOut');
const PROFILE_FAILED = Symbol('profileFailed');
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | typeof timedOut> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(timedOut), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(timedOut);
      });
  });
}

/**
 * True inside Expo Go (as opposed to a dev-client or store build).
 *
 * Expo Go owns the `exp://` scheme that Linking.createURL produces there, so
 * when Supabase redirects the OAuth callback back, iOS/Android hand it to Expo
 * Go's own generic "open a project" deep-link handler rather than routing it
 * to this app's pending openAuthSessionAsync promise. The promise therefore
 * never resolves with the code — confirmed on both platforms — and no amount
 * of app-side code can reclaim that scheme. A dev-client build owns
 * `shtepia-ime://` (app.json `scheme`, already registered in the Android
 * manifest) and does not have this problem.
 *
 * Detected by Expo Go's own native module (isRunningInExpoGo), not
 * Constants.executionEnvironment: on a Samsung A23 in Expo Go (SDK 58) that
 * did not report Expo Go, so Google sign-in skipped the web relay, Supabase
 * refused the exp:// address and the browser was left on a blank page.
 */
const IS_EXPO_GO = isRunningInExpoGo();

// Dev-only OAuth diagnostics (Metro console), on failure paths only — the
// happy path is silent. Never logs token/credential values, only the shape
// of what failed.
//
// Kept rather than deleted because of what was confirmed live: Supabase's
// /authorize endpoint 302s straight to Google for web, the native
// shtepia-ime:// scheme, AND an exp://<lan-ip>:8081/--/... Expo Go URL
// alike — it does not reject an unrecognized redirect_to upfront. A bad
// redirect therefore surfaces only after Google hands control back, as a
// silent 'cancel' indistinguishable from the user closing the browser.
// Without these the next such failure is invisible.
function oauthDebug(label: string, data?: Record<string, unknown>) {
  // Through the redacting dev-only logger (lib/debug), never raw console.
  debugWarn('oauth', `${label} ${data ? JSON.stringify(data) : ''}`);
}

type Role = 'client' | 'agent';

interface SignUpOptions {
  role?: Role;
  full_name?: string;
  agency_name?: string;
}

interface Profile {
  id: string;
  role: string | null;
  full_name: string | null;
  agency_name: string | null;
  avatar_url: string | null;
  preferred_language: string | null;
  [key: string]: unknown;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  isAgent: boolean;
  isClient: boolean;
  refreshProfile: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    options?: SignUpOptions,
    /**
     * `needsConfirmation` is false when Supabase returned a session, i.e. the
     * project has "Confirm email" off and the account is already signed in —
     * the caller must NOT send that user to the code-entry screen.
     */
  ) => Promise<{ error: Error | null; needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithProvider: (provider: Provider) => Promise<{ error: Error | null }>;
  /** Email-code (OTP) sign-in, same flow as web's AuthContext.sendOtp. */
  sendOtp: (email: string) => Promise<{ error: Error | null }>;
  /** `type` mirrors web: 'email' for a code from sendOtp, 'signup' for the
   *  confirmation code a password signup receives. */
  verifyOtp: (
    email: string,
    token: string,
    type?: 'email' | 'signup',
  ) => Promise<{ error: Error | null }>;
  /** Re-issues the code behind the resend link. Must be given the same `type`
   *  the code originally came from, or Supabase rejects the verify that
   *  follows. */
  resendCode: (
    email: string,
    type?: 'email' | 'signup',
  ) => Promise<{ error: Error | null }>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  /** Verifies the 6-digit code from the recovery e-mail, establishing a
   *  recovery session so the password can be changed in-app. */
  verifyRecoveryCode: (email: string, token: string) => Promise<{ error: Error | null }>;
  /** Sets a new password on the active (recovery) session, then ends the
   *  account's other sessions (best effort, reported in othersSignedOut). */
  updatePassword: (newPassword: string) => Promise<{ error: Error | null; othersSignedOut: boolean }>;
  /** Signed in: checks the current password on the server, then sets the new
   *  one and signs the other devices out (src/features/auth/lib/password.js). */
  changePassword: (currentPassword: string, newPassword: string) => Promise<ChangePasswordResult>;
  /** Resolves with the sign-out error, if any. The local session is dropped
   *  regardless — callers may surface the error but must not block on it. */
  signOut: () => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// The web build keeps the count across reloads in localStorage; the phone
// apps keep it in memory, for as long as the app runs.
const loginThrottle = createLoginThrottle(
  Platform.OS === 'web' && typeof localStorage !== 'undefined'
    ? {
        load: () => localStorage.getItem(THROTTLE_STORAGE_KEY),
        save: (v) => localStorage.setItem(THROTTLE_STORAGE_KEY, v),
      }
    : {},
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  // Bumped on every auth event; an in-flight sync() only commits if it is
  // still the most recent when it resolves. Without this, a slow profile
  // fetch started by an earlier event can land *after* a later SIGNED_OUT
  // has cleared state and silently resurrect a signed-out user.
  //
  // A ref rather than an effect-local `let` so signOut() can invalidate
  // in-flight work too — it clears state synchronously, but a fetch already
  // running still matched the then-current generation and would commit over
  // the cleared state, re-showing the signed-out user until SIGNED_OUT
  // arrived. Mirrors web's AuthContext.
  const generation = useRef(0);

  // null = this account has no profile row; a failed read throws instead, so
  // a network blip is never mistaken for "no profile" (which hides the
  // agent tools and the role until the next sign-in).
  const loadProfile = async (userId: string): Promise<Profile | null> => {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error) throw error;
    return (data as Profile | null) ?? null;
  };
  // On a failed read keep what we had for this same account.
  const keepOnFailure = (userId: string) => (prev: Profile | null) => (prev?.id === userId ? prev : null);

  // Mirrors web's AuthContext.applyPendingRole. OAuth and email-code signups
  // can't carry the role toggle through the provider/magic-link redirect, so
  // handle_new_user always defaults them to 'client' — profile.tsx stashes the
  // chosen role in AsyncStorage right before those two flows start (see
  // handleProvider/handleSendOtp), and this applies it once, only to an
  // account created moments ago. Signing in again later never rewrites an
  // existing role.
  const applyPendingRole = async (
    user: User,
    currentProfile: Profile | null,
  ): Promise<Profile | null> => {
    let pending: string | null = null;
    try {
      pending = await AsyncStorage.getItem('fho_pending_role');
      if (pending) await AsyncStorage.removeItem('fho_pending_role');
    } catch {
      return currentProfile;
    }
    // 'buyer' is the old name for client, still stashed by an older build.
    if (pending === 'buyer') pending = 'client';
    if (pending !== 'agent' && pending !== 'client') return currentProfile;
    if (!currentProfile || currentProfile.role === pending) return currentProfile;
    const isNewAccount =
      !!user.created_at && Date.now() - new Date(user.created_at).getTime() < 5 * 60 * 1000;
    if (!isNewAccount) return currentProfile;
    // Same narrowed SECURITY DEFINER RPC web uses (5-minute window,
    // agent<->buyer only) rather than a raw profiles UPDATE, which any
    // signed-in user could otherwise call on themselves to self-promote.
    const { data, error } = await supabase.rpc('claim_role', { new_role: pending });
    if (error) return currentProfile;
    return (data as Profile | null) ?? currentProfile;
  };

  useEffect(() => {
    let active = true;

    const sync = async (s: Session | null, myGeneration: number) => {
      if (!active || myGeneration !== generation.current) return;
      if (!s?.user) {
        setSession(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      // An unconfirmed email address opens nothing behind sign-in
      // (src/features/auth/lib/signupCode.js). Dropped locally: the token
      // stays unused rather than being revoked for a person still mid-signup.
      if (isUnverifiedEmailUser(s.user)) {
        setSession(null);
        setProfile(null);
        setLoading(false);
        supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        return;
      }

      // Started once, awaited with a ceiling, and still honoured if it lands
      // late — so a slow network delays the profile, never the whole app.
      const user = s.user;
      const profilePromise: Promise<Profile | null | typeof PROFILE_FAILED> = loadProfile(user.id)
        .then((p) => applyPendingRole(user, p))
        .catch(() => PROFILE_FAILED);

      const result = await withTimeout(profilePromise, PROFILE_FETCH_TIMEOUT_MS);
      if (!active || myGeneration !== generation.current) return;

      setSession(s);
      if (result === PROFILE_FAILED) setProfile(keepOnFailure(user.id));
      else if (result !== timedOut) setProfile(result);
      setLoading(false);

      // Took too long to block on, but the answer is still wanted: apply it
      // whenever it arrives, unless a newer auth event has superseded it.
      if (result === timedOut) {
        profilePromise.then((late) => {
          if (!active || myGeneration !== generation.current) return;
          if (late === PROFILE_FAILED) setProfile(keepOnFailure(user.id));
          else setProfile(late);
        });
      }
    };

    // A single subscription drives both initial hydration and every later
    // event: supabase-js fires INITIAL_SESSION exactly once per subscriber
    // after its own startup work resolves. This previously *also* called
    // getSession() separately, so a cold start ran two concurrent profile
    // fetches racing each other — and, because applyPendingRole consumes the
    // one-shot `fho_pending_role` key, which of the two saw it was undefined.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, s) => {
      const decision = classifyAuthEvent(event, s);

      // A 'none' event carries nothing actionable, so it must not touch the
      // generation counter. Bumping it here invalidated any sync() already
      // awaiting a profile: that sync then returned at its generation check
      // WITHOUT setting session or clearing `loading`, and nothing else would
      // either — leaving the splash up until the 8s failsafe, which then
      // opened the app signed-OUT despite a perfectly valid session.
      // TOKEN_REFRESHED/SIGNED_IN/USER_UPDATED all classify as 'none' when
      // they arrive without a session, which is exactly when a flaky
      // connection is most likely to produce one mid-startup.
      if (decision.action === 'none') return;

      generation.current += 1;
      const myGeneration = generation.current;

      if (decision.action === 'clear') {
        setSession(null);
        setProfile(null);
        setLoading(false);
      } else if (decision.action === 'sync' || decision.action === 'sync-welcome') {
        // 'sync-welcome' is web's toast case; mobile has no welcome toast, so
        // both land here. TOKEN_REFRESHED with no session is a no-op, which
        // stops the hourly refresh from re-fetching the profile for nothing.
        sync(s, myGeneration);
      }
    });

    // Unconditional last resort. AppGate (app/_layout.tsx) holds the splash
    // screen while `loading` is true, so anything that can stall before it is
    // cleared can strand the user on a splash screen forever.
    //
    // This used to bail out on `generation.current > 0`, which disarmed it the
    // instant INITIAL_SESSION fired — i.e. before the profile fetch had even
    // started, leaving the slowest step of startup with no ceiling at all. It
    // now fires regardless; if startup already finished, `loading` is false
    // and the setState is a no-op.
    const initTimeout = setTimeout(() => {
      if (!active) return;
      setLoading((current) => {
        if (current) {
          debugWarn('auth', `init exceeded ${AUTH_INIT_TIMEOUT_MS}ms; opening the app anyway`);
        }
        return false;
      });
    }, AUTH_INIT_TIMEOUT_MS);

    return () => {
      clearTimeout(initTimeout);
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (!session?.user) return;
    const id = session.user.id;
    try {
      setProfile(await loadProfile(id));
    } catch {
      setProfile(keepOnFailure(id));
    }
  };

  const signUp = async (
    email: string,
    password: string,
    options?: SignUpOptions,
  ) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          role: options?.role ?? 'client',
          full_name: options?.full_name,
          agency_name: options?.agency_name,
        },
      },
    });
    // Whether the caller must collect a confirmation code, decided by what
    // Supabase actually returned rather than assumed. With "Confirm email" ON
    // there is a user but no session and a code arrives by email; with it OFF
    // there is a session and no mail is ever sent. Sending everyone to the
    // code screen strands an already-signed-in user on a dead end.
    // Mirrors src/features/auth/AuthContext.jsx.
    // A registered address gets a look-alike answer and no email; saying so
    // beats a code screen waiting for a code that never comes.
    if (!error && isExistingAccount(data)) {
      return { error: existingAccountError() as Error, needsConfirmation: false };
    }
    return {
      error: error as Error | null,
      needsConfirmation: !error && !data?.session,
    };
  };

  const signIn = async (email: string, password: string) => {
    // Password guessing waits here first (src/features/auth/lib/loginThrottle.js).
    const gate = loginThrottle.check(email);
    if (!gate.allowed) return { error: tooManyAttemptsError(gate.waitMs) as Error };
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (isWrongPassword(error)) loginThrottle.fail(email);
    else if (!error) loginThrottle.succeed(email);
    return { error: error as Error | null };
  };

  const signInWithProvider = async (provider: Provider) => {
    if (provider === 'apple' && Platform.OS === 'ios') {
      return signInWithAppleNative();
    }

    if (Platform.OS === 'web') {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: origin, queryParams: oauthQueryParams(provider) },
      });
      return { error: error as Error | null };
    }

    // makeRedirectUri() rather than Linking.createURL(): it is the API
    // expo-auth-session builds its own flows on, and it resolves per
    // environment without the caller choosing — Expo Go gets
    // exp://<lan-host>/--/auth/callback, a dev-client or store build gets the
    // app.json scheme (shtepia-ime://auth/callback). One call, three
    // environments, and the web branch above never reaches here.
    //
    // Whatever it returns must be present in Supabase's
    // Authentication → URL Configuration → Redirect URLs. If it is not,
    // Supabase refuses the redirect_to *after* Google has already
    // authenticated the user and sends the browser to its own error page
    // instead — an https URL that can never match this scheme, so the auth
    // session ends with no callback. That failure is indistinguishable from
    // a user cancelling, which is exactly why the exact value is logged
    // below rather than guessed at.
    //
    // Except in Expo Go: there makeRedirectUri can answer with the store
    // build's shtepia-ime://auth/callback (it trusts executionEnvironment,
    // which a Samsung in Expo Go misreports), an address Expo Go cannot
    // receive, and sign-in ended on the website. Expo Go's return address is
    // built from the origin it loaded the code from instead
    // (src/lib/oauthRelay.js expoGoCallback).
    const madeRedirect = makeRedirectUri({ path: 'auth/callback' });
    const appRedirect = IS_EXPO_GO
      ? expoGoCallback(getBundleOrigin()) ?? (/^exps?:\/\//.test(madeRedirect) ? madeRedirect : null)
      : madeRedirect;

    // Under Expo Go the website relay only hands the code to an allowed
    // address (oauthRelay.isAppCallback). Anything else would sign the person
    // in on the website and leave the app signed out, so refuse up front
    // rather than send them on a sign-in that cannot come back.
    if (IS_EXPO_GO && !isAllowedRelayTarget(appRedirect)) {
      oauthDebug('Expo Go return address cannot receive a sign-in', { appRedirect, madeRedirect });
      return { error: new Error('expo_go_return_address_not_allowed') };
    }
    if (!appRedirect) {
      return { error: new Error('no_app_return_address') };
    }

    // Expo Go's address cannot be allow-listed. Verified against the live
    // project by binding a redirect_to to an OAuth state and replaying the
    // callback: exp://<host>:<port>/--/auth/callback is refused, and so is a
    // broad `exp://**`, while shtepia-ime://auth/callback is honored. So the
    // scheme itself is fine — Supabase's matcher will not accept a host:port
    // authority on a non-http scheme.
    //
    // The web callback IS allow-listed, and Supabase preserves extra query
    // parameters through the redirect (also verified). So under Expo Go the
    // OAuth result is routed through the web callback, which forwards it to
    // this app — see relayToNativeApp in src/features/auth/pages/AuthCallback.jsx,
    // where the permitted target schemes are constrained to prevent an open
    // redirect leaking the authorization code.
    //
    // A dev-client or store build owns shtepia-ime:// and is allow-listed
    // directly, so it skips the relay entirely — the detour is Expo Go's
    // problem alone and disappears with it.
    const webOrigin = process.env.EXPO_PUBLIC_WEB_ORIGIN ?? 'https://real-estate-app-hazel-seven.vercel.app';
    const redirectTo = IS_EXPO_GO
      ? `${webOrigin}/auth/callback?rt=${encodeURIComponent(appRedirect)}`
      : appRedirect;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        // Google's account chooser every time (src/features/auth/lib/oauthOptions.js).
        queryParams: oauthQueryParams(provider),
      },
    });

    if (error) {
      oauthDebug('signInWithOAuth rejected before opening browser', { message: error.message });
      return { error: error as Error | null };
    }

    // Second argument is appRedirect, NOT redirectTo: it tells the auth
    // session which URL ends the flow, and that is always this app's own
    // address. Under the relay, redirectTo is an https page the browser
    // merely passes through on its way here — waiting for that instead would
    // end the session one hop early, before the code reached the app.
    const result = await WebBrowser.openAuthSessionAsync(data.url, appRedirect);

    if (result.type !== 'success') {
      // 'cancel' means the auth session closed without a URL matching
      // appRedirect. Two very different causes produce it: the user dismissed
      // the browser, or Supabase rejected redirectTo and sent the browser
      // somewhere this scheme can never match. The API cannot tell them
      // apart, so this returns no error (a real cancel must not look like a
      // failure) and logs the two redirect URIs instead — if redirectTo is
      // absent from the Supabase allow-list, that is the cause.
      oauthDebug('auth session closed without reaching the app', {
        type: result.type,
        appRedirect,
        redirectTo,
        viaRelay: IS_EXPO_GO,
      });
      return { error: null };
    }

    const url = new URL(result.url);
    const code = url.searchParams.get('code');
    const oauthError = url.searchParams.get('error');
    const errorDescription = url.searchParams.get('error_description');

    if (oauthError) {
      // Reuses friendlyAuthError's existing 'provider is not enabled' /
      // 'Unsupported provider' matches (profile.tsx) — no new copy needed.
      return { error: new Error(errorDescription || oauthError) };
    }

    if (code) {
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        oauthDebug('session exchange (pkce) failed', { message: exchangeError.message });
      }
      return { error: exchangeError as Error | null };
    }

    // Not assuming PKCE: this client sets flowType 'pkce', so a `?code=` is
    // expected — but if the instance ever answers with the implicit flow the
    // tokens arrive in the URL *fragment*, which searchParams cannot see.
    // Handling both means a change in Supabase's response shape degrades to a
    // working sign-in rather than a silent "no code received".
    const fragment = new URLSearchParams(url.hash.replace(/^#/, ''));
    const accessToken = fragment.get('access_token');
    const refreshToken = fragment.get('refresh_token');
    if (accessToken && refreshToken) {
      const { error: setErr } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (setErr) {
        oauthDebug('session set (implicit) failed', { message: setErr.message });
      }
      return { error: setErr as Error | null };
    }

    oauthDebug('callback carried neither code nor tokens', {
      hasQuery: url.search.length > 1,
      hasFragment: url.hash.length > 1,
    });
    return {
      error: new Error(
        'No authorization code received — check that the provider is enabled in Supabase Dashboard',
      ),
    };
  };

  // Mirrors web's AuthContext.sendOtp/verifyOtp so the email-code flow behaves
  // identically on both platforms. On native the emailed magic *link* can't
  // hand a session back to the app the way it does in a browser, so the
  // 6-digit code is the path here — hence no emailRedirectTo.
  const sendOtp = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({ email });
    return { error: error as Error | null };
  };

  const verifyOtp = async (
    email: string,
    token: string,
    type: 'email' | 'signup' = 'email',
  ) => {
    const { error } = await supabase.auth.verifyOtp({ email, token, type });
    return { error: error as Error | null };
  };

  // Mirrors web's AuthContext.resendCode: a signup confirmation code goes
  // through auth.resend(), while an OTP code is just another signInWithOtp.
  const resendCode = async (email: string, type: 'email' | 'signup' = 'email') => {
    if (type === 'signup') {
      const { error } = await supabase.auth.resend({ type: 'signup', email });
      return { error: error as Error | null };
    }
    return sendOtp(email);
  };

  // Web passes `redirectTo: <origin>/profile`. Native deliberately doesn't:
  // the recovery link has to open a screen that can set a new password, and
  // this app has no such screen (nor a registered deep link for one). Omitting
  // redirectTo makes Supabase fall back to the project's Site URL — the web
  // app — so the reset completes there and the new password works here.
  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return { error: error as Error | null };
  };

  /**
   * Completes password recovery without leaving the app.
   *
   * The recovery e-mail carries a 6-digit code as well as a link, so mobile
   * does not need a deep link at all: verifying the code with type
   * 'recovery' establishes a real session, and updateUser then changes the
   * password on that session's authority.
   *
   * This replaces sending mobile users to the web app to finish — a genuine
   * dead end for anyone who only has the app installed.
   */
  const verifyRecoveryCode = async (email: string, token: string) => {
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'recovery' });
    return { error: error as Error | null };
  };

  /** Only meaningful while a recovery session is active — that session is what
   *  authorizes the change, exactly as on web. */
  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { error: error as Error | null, othersSignedOut: false };
    // Resetting a forgotten password may be locking someone else out: end
    // every other session too, as web does.
    return { error: null, othersSignedOut: await signOutOtherDevices(supabase) };
  };

  const changePassword = (currentPassword: string, newPassword: string) =>
    changePasswordOnServer(supabase, { email: session?.user?.email ?? '', currentPassword, newPassword });

  const signOut = async () => {
    // Invalidate first: a profile fetch already in flight is now stale and
    // would otherwise still match the current generation and commit.
    generation.current += 1;
    // While still signed in: stop this device getting the account's pushes
    // (a shared phone must not keep receiving the previous person's).
    await forgetDevice();
    // supabase-js keeps the stored session when the server cannot be reached
    // (offline, a timeout, a paused project), which brought the account back
    // on the next launch; signOutOfDevice removes it either way.
    const { error } = await signOutOfDevice(supabase);
    // Cleared here too, so sign-out is synchronous rather than waiting on the
    // SIGNED_OUT event, and the error is surfaced instead of discarded,
    // matching web.
    setSession(null);
    setProfile(null);
    setLoading(false);
    return { error: error as Error | null };
  };

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        profile,
        loading,
        isAgent: profile?.role === 'agent',
        isClient: profile?.role === 'client' || profile?.role === 'buyer',
        refreshProfile,
        signUp,
        signIn,
        signInWithProvider,
        sendOtp,
        verifyOtp,
        resendCode,
        resetPassword,
        verifyRecoveryCode,
        updatePassword,
        changePassword,
        signOut,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
