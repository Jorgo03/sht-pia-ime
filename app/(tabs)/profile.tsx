import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Provider } from '@supabase/supabase-js';

import { PRIVACY_POLICY_URL, TERMS_URL } from '@/lib/legal';
import { SITE_URL } from '@/lib/site';
import { IS_WEB } from '@/constants/web-frame';
import { isModerator } from '@/src/features/moderation/lib/moderation';
import { collectMyData, deliverMyData } from '@/lib/data-export';
import { supabase } from '@/lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { type AtticoPalette, Fonts, InlineTarget, Radii, Site } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useFavorites } from '@/contexts/favorites-context';
import { KeyboardDoneBar } from '@/components/ui/keyboard-done-bar';
import { useTheme } from '@/contexts/theme-context';
import { useTabBarClearance } from '@/components/liquid-tab-bar';
import { AppHeader } from '@/components/ui/app-header';
import { EditProfileSheet } from '@/components/profile/edit-profile-sheet';
import { NotificationsSheet } from '@/components/profile/notifications-sheet';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { GhostBtn, PrimaryCTA } from '@/components/ui/buttons';
import { DuskHero } from '@/components/ui/dusk-hero';
import { GoogleLogo } from '@/components/ui/google-logo';
import { GradientBackground } from '@/components/ui/gradient-background';
import { OtpInput, OTP_LENGTH } from '@/components/ui/otp-input';
import { PasswordChecklist } from '@/components/ui/password-checklist';
// One mapper for both apps (error codes first, then Supabase's text).
import { friendlyError as friendlyAuthError, retryAfterSeconds } from '@/src/lib/authErrors';
import {
  blockedCodeKey,
  codeExpiry,
  formatCountdown,
  pendingCodeNote,
  rejectedCodeKey,
  RESEND_WAIT_S as RESEND_COOLDOWN_S,
  restorableCode,
  secondsLeft,
} from '@/src/features/auth/lib/signupCode';
import { newPasswordError, passwordStrengthError } from '@/src/features/auth/lib/password';
import { providerEnabled } from '@/src/features/auth/lib/authLinks';
import { openedAtLaunch, START_PARAM } from '@/src/features/auth/lib/startScreen';
import { ChangePasswordSheet } from '@/components/profile/change-password-sheet';
import { useProfileStats } from '@/hooks/use-profile-stats';
import { PROFILE_LIMITS, type ProfileFields } from '@/src/features/auth/lib/profileForm';
import { useUnreadMessages } from '@/hooks/use-unread-messages';
import { useReadableColumn } from '@/hooks/use-responsive';
import { APPLE_SIGN_IN_ENABLED } from '@/src/features/auth/lib/oauthOptions';
import { EMAIL_SENDING_ENABLED } from '@/constants/features';
import { ERA_CLEARANCE, EraButton } from '@/components/era/era-button';

type Role = 'client' | 'agent';

/** Seconds the resend link stays locked after a code goes out — same 30 web uses. */
const PENDING_CODE_KEY = 'fho_pending_code';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ProfileScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    user,
    profile,
    isAgent: isAgentAccount,
    refreshProfile,
    signIn,
    signUp,
    signOut,
    signInWithProvider,
    sendOtp,
    verifyOtp,
    resendCode,
    resetPassword,
    verifyRecoveryCode,
    updatePassword,
    loading: authLoading,
  } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  // A centred column on an unfolded Fold or a spanned Duo (hooks/use-responsive).
  const readable = useReadableColumn();
  // Replaces the hardcoded 110 these scrolls used to carry — that was
  // eyeballed against one device's home-indicator inset and came up short on
  // any phone with a larger one.
  const tabBarClearance = useTabBarClearance() + ERA_CLEARANCE;
  const unreadMessages = useUnreadMessages();
  const { favoriteProperties } = useFavorites();
  const stats = useProfileStats();

  // Website only: a "Moderation" row for people in public.moderators (the
  // page itself is web only, and the database enforces the same rule).
  const [canModerate, setCanModerate] = useState(false);
  useEffect(() => {
    if (!IS_WEB || !user) return;
    let active = true;
    isModerator(supabase).then((ok) => {
      if (active) setCanModerate(ok);
    });
    return () => {
      active = false;
    };
  }, [user]);

  // Opened as the app's first screen (components/auth/signed-out-start.tsx):
  // offer browsing without an account, and go Home once signed in.
  const params = useLocalSearchParams<{ [START_PARAM]?: string }>();
  const atLaunch = openedAtLaunch(params[START_PARAM]);
  const leaveStart = () => {
    router.setParams({ [START_PARAM]: undefined });
    router.navigate('/' as Href);
  };
  const sentHome = useRef(false);
  useEffect(() => {
    if (!atLaunch || !user || sentHome.current) return;
    sentHome.current = true;
    router.setParams({ [START_PARAM]: undefined });
    router.navigate('/' as Href);
  }, [atLaunch, user, router]);

  // On the website the documents are this app's own pages; the phone apps
  // open them on the website (lib/legal.ts).
  const openLegal = (doc: 'privacy' | 'terms') => {
    if (IS_WEB) router.push(`/${doc}` as Href);
    else Linking.openURL(doc === 'privacy' ? PRIVACY_POLICY_URL : TERMS_URL).catch(() => {});
  };
  // The city photos on Home are CC-licensed and need their authors named; the
  // list is the website's /credits page (bug-fix pass 2026-12-03, item 11).
  const openCredits = () => {
    Linking.openURL(`${SITE_URL}/credits`).catch(() => {});
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  // Signing in opens on email and password (owner decision, DECISIONS.md §19);
  // the emailed code is one tap away.
  const [useEmailCode, setUseEmailCode] = useState(false);
  const emailFirst = !isSignUp && useEmailCode;
  const [role, setRole] = useState<Role>('client');
  const [loading, setLoading] = useState(false);
  // Tracks which provider button is mid-redirect, so the others stay usable
  // and a double-tap on the same one can't fire a second redirect — mirrors
  // web's single `providerLoading` state rather than one flag per provider.
  const [providerLoading, setProviderLoading] = useState<Provider | null>(null);
  // Width of the sign-in provider buttons' row: one column below 300px.
  const [socialRowWidth, setSocialRowWidth] = useState(0);
  const socialOneColumn = socialRowWidth > 0 && socialRowWidth < 300;
  // Email-code (OTP) flow — web's equivalent lives in Profile.jsx's
  // handleGoogleOtp/otpStep state.
  const [otpSending, setOtpSending] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerifying, setOtpVerifying] = useState(false);
  // Which kind of code the entry step is currently collecting. Supabase
  // rejects a verify whose `type` does not match how the code was issued, so
  // a password signup's confirmation code must be verified as 'signup', not
  // 'email'. This was hardcoded to 'email', which left email+password signup
  // a dead end on mobile: the confirmation code arrived with nowhere in the
  // app to enter it. Mirrors web's Profile.jsx `otpType`.
  const [otpType, setOtpType] = useState<'email' | 'signup'>('email');
  // Reddens the six boxes together after a rejected code, cleared on the next
  // keystroke — same signal web gives via `.otp-digit.error`.
  const [otpError, setOtpError] = useState(false);
  // The sign-up code's 10-minute life and wrong-guess count
  // (src/features/auth/lib/signupCode.js). The expiry is null when the code
  // was sent before this screen opened, so its start is unknown.
  const [codeExpiresAt, setCodeExpiresAt] = useState<number | null>(null);
  const [codeAttempts, setCodeAttempts] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  // Said on the code screen itself rather than in Alert.alert, which
  // react-native-web leaves empty: the website build showed nothing at all.
  const [codeNotice, setCodeNotice] = useState<{ text: string; tone: 'error' | 'info' } | null>(null);
  // The sign-in / sign-up form's own message, for the same reason.
  const [formError, setFormError] = useState<string | null>(null);
  // Sign-up for an address that already has an account: the error alone read
  // as a broken form (REGISTRATION_FAILURE_AUDIT.md RC1), so it comes with
  // the three ways forward.
  const [existingAccount, setExistingAccount] = useState(false);
  // A refused password gets the same help: most often the account was made
  // with Google (no password) or the password is forgotten.
  const [wrongPassword, setWrongPassword] = useState(false);
  // Seconds left on the resend lock. Web starts this at 30 on every send so a
  // user can't hammer the endpoint into a Supabase rate-limit.
  const [cooldown, setCooldown] = useState(0);
  // Set synchronously, before the button re-renders as busy: a quick double
  // tap would otherwise send two codes (the second silently invalidates the
  // first), or verify one code twice (the second attempt fails as "used").
  const sendingCode = useRef(false);
  const verifyingCode = useRef(false);
  const [resetSending, setResetSending] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // Local copies so TypeScript keeps the null-narrowing inside the onPress
  // closures below — narrowing of an imported binding does not survive one.
  // Account deletion is mandatory for store approval (Apple 5.1.1(v), Google
  // Play data-deletion policy) when an app lets users create accounts.
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  // "Download my data" (privacy policy §8): an Excel report of the person's own rows.
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);

  const handleDownloadData = async () => {
    if (exporting || !user) return;
    setExporting(true);
    setExportError(false);
    try {
      await deliverMyData(await collectMyData(user.id), user, t);
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(false);
    try {
      // The Edge Function derives the account from the caller's verified
      // access token — nothing identifying is sent in the body.
      const { error } = await supabase.functions.invoke('delete-account', { body: {} });
      if (error) throw error;
      setDeleteOpen(false);
      // The auth user is gone; clear the local session so the app returns to
      // the signed-out state rather than holding a token for a deleted user.
      await signOut();
    } catch {
      setDeleteError(true);
    } finally {
      setDeleting(false);
    }
  };
  // Password recovery, completed in-app: null → 'email' (which account) →
  // 'code' (the 6 digits from the e-mail) → 'password' (choose a new one).
  // Mirrors the web flow.
  const [recoveryStep, setRecoveryStep] = useState<'email' | 'code' | 'password' | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Resend cooldown ticker. Guarded on `cooldown > 0` rather than `cooldown`
  // so it schedules one interval for the whole countdown instead of tearing
  // down and re-creating a timer every second.
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cooldown > 0]);

  const forgetPendingCode = () => {
    AsyncStorage.removeItem(PENDING_CODE_KEY).catch(() => {});
  };

  // Back to the code screen after the system closed the app while the person
  // read the email (signupCode.js restorableCode).
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(PENDING_CODE_KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const pending = restorableCode(raw);
        if (!pending) {
          AsyncStorage.removeItem(PENDING_CODE_KEY).catch(() => {});
          return;
        }
        setEmail(pending.email);
        setUseEmailCode(true);
        setOtpType('email');
        setCodeExpiresAt(pending.expiresAt);
        setClock(Date.now());
        setCooldown(pending.resendWait);
        setOtpStep(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (user) AsyncStorage.removeItem(PENDING_CODE_KEY).catch(() => {});
  }, [user]);

  // Code expiry countdown: one interval while a code with a known expiry is
  // on screen.
  useEffect(() => {
    if (!otpStep || codeExpiresAt == null) return;
    const id = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(id);
  }, [otpStep, codeExpiresAt]);
  const codeLeft = otpStep ? secondsLeft(codeExpiresAt, clock) : null;
  const codeExpired = codeLeft === 0;
  // Once the code has expired that is the news, over any earlier info line.
  const shownNotice =
    codeExpired && codeNotice?.tone !== 'error'
      ? { text: t('errors.codeExpired'), tone: 'error' as const }
      : codeNotice;

  // Opens code entry. `fresh` when this screen just had the code sent, so
  // its expiry is known; `resendWait` locks the resend button that long.
  const openCodeEntry = (type: 'email' | 'signup', resendWait: number, fresh: boolean) => {
    const now = Date.now();
    setOtpType(type);
    setOtpCode('');
    setOtpError(false);
    setCodeNotice(null);
    setCodeAttempts(0);
    setClock(now);
    setCodeExpiresAt(fresh ? codeExpiry(now) : null);
    setCooldown(resendWait);
    setOtpStep(true);
  };

  // Mirrors web's validate(): same rules, same order, so the two apps reject
  // (and word) a bad submission identically. Previously this screen only
  // checked for non-empty fields — a malformed email or a 3-character
  // password reached Supabase and came back as a raw, unlocalized error.
  //
  // The 8-char minimum is a signup-time policy, not a login-time one — an
  // existing account may predate this rule with a shorter password, and
  // Supabase's own /token endpoint (not this form) is the authority on
  // whether a login password is correct. This previously applied the
  // signup-only rule unconditionally, so a login with a blank or short
  // password showed "at least 8 characters" instead of a login-appropriate
  // message — same defect web's Profile.jsx had, fixed there first.
  const validateAuth = (): boolean => {
    const problem = (() => {
      if (!EMAIL_RE.test(email.trim())) return 'errors.invalidEmail';
      if (isSignUp) {
        const weak = passwordStrengthError(password);
        if (weak) return weak;
        if (fullName.trim().length < 2) return 'errors.nameRequired';
        if (password !== confirmPassword) return 'errors.passwordMismatch';
        // The office is part of an agent's account; buyers have none.
        if (role === 'agent' && agencyName.trim().length < 2) return 'errors.officeRequired';
      } else if (!password) {
        return 'errors.passwordRequired';
      }
      return null;
    })();
    setFormError(problem ? t(problem) : null);
    setExistingAccount(false);
    setWrongPassword(false);
    return !problem;
  };

  const handleAuth = async () => {
    // Same re-entry guard as web: the button's `disabled` covers taps, but a
    // guard here is what actually makes a second submit impossible regardless
    // of how it was triggered.
    if (loading) return;
    if (!validateAuth()) return;
    const cleanEmail = email.trim();
    setEmail(cleanEmail);
    setLoading(true);
    if (isSignUp) {
      // OAuth and email-code signups can't carry the role toggle through
      // their redirect, so those two paths stash it for applyPendingRole to
      // claim afterward (see handleProvider/handleSendOtp below) — but a
      // password signup passes role straight through signUp's own metadata,
      // so no stash is needed here, and any stale stash from an abandoned
      // OAuth attempt must not leak into this flow.
      try {
        await AsyncStorage.removeItem('fho_pending_role');
      } catch {
        /* ignore */
      }
      const { error, needsConfirmation } = await signUp(cleanEmail, password, {
        role,
        full_name: fullName.trim() || undefined,
        agency_name: role === 'agent' ? agencyName.trim() || undefined : undefined,
      });
      setLoading(false);
      if (error) {
        // Includes an address that already has an account (auth-context's
        // isExistingAccount): stay on the form, nothing was sent.
        const code = (error as { code?: string }).code;
        setExistingAccount(code === 'user_already_exists' || code === 'email_exists');
        setFormError(friendlyAuthError(error, t));
      } else if (needsConfirmation) {
        // The pending account exists and its code is on the way: the
        // "Verify your email" step, with the code's 10 minutes counting.
        openCodeEntry('signup', RESEND_COOLDOWN_S, true);
      }
      // Otherwise email confirmation is off and signUp already returned a
      // session: the auth listener swaps this screen to the signed-in profile
      // on its own. Showing the code entry here would strand a registered,
      // signed-in user waiting for a mail that is never sent.
    } else {
      const { error } = await signIn(cleanEmail, password);
      setLoading(false);
      if ((error as { code?: string } | null)?.code === 'email_not_confirmed') {
        // Not a dead end: the confirmation code (or a fresh one) finishes it.
        openCodeEntry('signup', 0, false);
        setCodeNotice({ text: t('auth.confirmFirst'), tone: 'info' });
      } else if (error) {
        setWrongPassword((error as { code?: string }).code === 'invalid_credentials');
        setFormError(friendlyAuthError(error, t));
      }
    }
  };

  // Mirrors web's handleGoogleOtp: needs the email field filled first, then
  // swaps the form to code entry rather than navigating away.
  const handleSendOtp = async () => {
    const cleanEmail = email.trim();
    if (!EMAIL_RE.test(cleanEmail)) {
      setFormError(t(cleanEmail ? 'errors.invalidEmail' : 'auth.enterEmail'));
      return;
    }
    setFormError(null);
    setEmail(cleanEmail);
    // OTP signups carry no role metadata either — same stash-and-apply path
    // as OAuth (see auth-context's applyPendingRole), and overwriting here
    // means an aborted OAuth click can't leak its role choice into this flow.
    try {
      await AsyncStorage.setItem('fho_pending_role', role);
    } catch {
      /* storage blocked — role stays buyer */
    }
    if (sendingCode.current) return;
    sendingCode.current = true;
    setOtpSending(true);
    const { error } = await sendOtp(cleanEmail).finally(() => {
      sendingCode.current = false;
    });
    setOtpSending(false);
    const wait = retryAfterSeconds(error);
    if (wait) {
      // A code went to this address moments ago and is still valid: go to
      // code entry, and unlock "resend" when the server will accept it.
      openCodeEntry('email', wait, false);
      setCodeNotice({ text: t('errors.waitSeconds', { s: wait }), tone: 'info' });
      return;
    }
    // Only a request Supabase accepted reaches the code screen. A refusal
    // stays here with a plain message, never the server's own wording.
    if (error) {
      setFormError(friendlyAuthError(error, t));
      return;
    }
    AsyncStorage.setItem(PENDING_CODE_KEY, pendingCodeNote(cleanEmail)).catch(() => {});
    openCodeEntry('email', RESEND_COOLDOWN_S, true);
  };

  // Resend is a distinct call from the first send: a code that came from a
  // password signup has to be re-issued as type 'signup', which sendOtp can't
  // do. This screen only ever originates 'email' codes, but going through
  // resendCode keeps the two platforms on one path.
  const handleResendOtp = async () => {
    if (cooldown > 0 || otpSending) return;
    // Same guard web has: `email` can be blank if the screen re-rendered
    // between steps, and resending with an empty address 400s.
    if (!EMAIL_RE.test(email.trim())) {
      setCodeNotice({ text: t('errors.invalidEmail'), tone: 'error' });
      return;
    }
    if (sendingCode.current) return;
    sendingCode.current = true;
    setOtpSending(true);
    const { error } = await resendCode(email.trim(), otpType).finally(() => {
      sendingCode.current = false;
    });
    setOtpSending(false);
    const wait = retryAfterSeconds(error);
    if (wait) {
      setCooldown(wait);
      setCodeNotice({ text: t('errors.waitSeconds', { s: wait }), tone: 'info' });
      return;
    }
    if (error) {
      setCodeNotice({ text: friendlyAuthError(error, t), tone: 'error' });
      return;
    }
    // Success was previously silent — the only signal was the link text
    // switching to "Resend in 30s", which is easy to miss while waiting on an
    // e-mail, so a working resend read as a broken one. Web already confirmed
    // via auth.otpSent; this brings mobile in line.
    //
    // The stale digits are cleared too: a resend invalidates the previous
    // code, so leaving the old (often wrong) ones on screen invites the user
    // to submit a code that can no longer succeed.
    // A new code: a new 10 minutes and a new allowance of wrong guesses.
    if (otpType === 'email') {
      AsyncStorage.setItem(PENDING_CODE_KEY, pendingCodeNote(email.trim())).catch(() => {});
    }
    openCodeEntry(otpType, RESEND_COOLDOWN_S, true);
    // Says that earlier codes stopped working: entering the first email's
    // code after a resend is the common way to hit "wrong or expired".
    setCodeNotice({ text: t('auth.newCodeSent'), tone: 'info' });
  };

  // Takes the code as an argument: the Verify button passes the code it shows.
  const handleVerifyOtp = async (code: string) => {
    if (code.length < OTP_LENGTH || verifyingCode.current) return;
    // An expired code, or one past the wrong-guess cap, would only be refused
    // and spend the per-IP verification budget: ask for a new one instead.
    const blocked = blockedCodeKey({ expiresAt: codeExpiresAt, attempts: codeAttempts });
    if (blocked) {
      setCodeNotice({ text: t(blocked), tone: 'error' });
      setOtpCode('');
      setOtpError(true);
      return;
    }
    verifyingCode.current = true;
    setOtpVerifying(true);
    setCodeNotice(null);
    const { error } = await verifyOtp(email, code, otpType).finally(() => {
      verifyingCode.current = false;
    });
    setOtpVerifying(false);
    if (error) {
      const attempts = codeAttempts + 1;
      setCodeAttempts(attempts);
      const key = rejectedCodeKey(error, { expiresAt: codeExpiresAt, attempts });
      setCodeNotice({ text: key ? t(key) : friendlyAuthError(error, t), tone: 'error' });
      setOtpCode('');
      setOtpError(true);
      return;
    }
    // A successful verify puts a session in place; AuthProvider's
    // onAuthStateChange swaps this screen to the signed-in dashboard.
    forgetPendingCode();
    setOtpStep(false);
  };

  // Recovery now completes in-app. The e-mail carries a 6-digit code as well
  // as a link, so verifying that code with type 'recovery' yields a real
  // session and the new password can be set here — no deep link, and no
  // sending the user to the web app to finish, which was a dead end for
  // anyone who only has the app installed.
  // Step A. The answer is the same whether or not the address has an account
  // (Supabase answers 200 either way), so the app never tells a stranger who
  // is registered. Guarded like the other sends: a second reset email would
  // make the first one's code stop working.
  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!EMAIL_RE.test(cleanEmail)) {
      Alert.alert(t('common.error'), t('errors.invalidEmail'));
      return;
    }
    if (sendingCode.current) return;
    sendingCode.current = true;
    setEmail(cleanEmail);
    setResetSending(true);
    const { error } = await resetPassword(cleanEmail).finally(() => {
      sendingCode.current = false;
    });
    setResetSending(false);
    const wait = retryAfterSeconds(error);
    if (error && !wait) {
      Alert.alert(t('common.error'), friendlyAuthError(error, t));
      return;
    }
    // A code went to this address moments ago and is still valid: go on to
    // the code, with the resend unlocked when the server will take it.
    setOtpCode('');
    setOtpError(false);
    setCooldown(wait ?? RESEND_COOLDOWN_S);
    setRecoveryStep('code');
    Alert.alert(wait ? t('errors.waitSeconds', { s: wait }) : t('auth.resetCodeSent', { email: cleanEmail }));
  };

  const handleVerifyRecovery = async (code: string) => {
    if (code.length < OTP_LENGTH || verifyingCode.current) return;
    verifyingCode.current = true;
    setOtpVerifying(true);
    const { error } = await verifyRecoveryCode(email.trim(), code).finally(() => {
      verifyingCode.current = false;
    });
    setOtpVerifying(false);
    if (error) {
      setOtpCode('');
      setOtpError(true);
      Alert.alert(t('common.error'), friendlyAuthError(error, t));
      return;
    }
    // The recovery session is live from here; move to setting the password.
    setRecoveryStep('password');
  };

  const handleSetNewPassword = async () => {
    if (loading) return;
    const invalid = newPasswordError(newPassword, confirmNewPassword);
    if (invalid) {
      Alert.alert(t('common.error'), t(invalid));
      return;
    }
    setLoading(true);
    const { error, othersSignedOut } = await updatePassword(newPassword);
    setLoading(false);
    if (error) {
      Alert.alert(t('common.error'), friendlyAuthError(error, t));
      return;
    }
    // verifyOtp already signed the user in, so there is nothing further to do
    // — clear the recovery UI and the signed-in dashboard renders itself.
    setNewPassword('');
    setConfirmNewPassword('');
    setRecoveryStep(null);
    Alert.alert(t('auth.recoverySuccess'), othersSignedOut ? t('security.othersSignedOut') : undefined);
  };

  const handleResendRecovery = async () => {
    if (cooldown > 0 || resetSending || sendingCode.current) return;
    sendingCode.current = true;
    setResetSending(true);
    const { error } = await resetPassword(email.trim()).finally(() => {
      sendingCode.current = false;
    });
    setResetSending(false);
    const wait = retryAfterSeconds(error);
    if (wait) {
      setCooldown(wait);
      Alert.alert(t('errors.waitSeconds', { s: wait }));
      return;
    }
    if (error) {
      Alert.alert(t('common.error'), friendlyAuthError(error, t));
      return;
    }
    setOtpCode('');
    setOtpError(false);
    setCooldown(RESEND_COOLDOWN_S);
    Alert.alert(t('auth.newCodeSent'));
  };

  const handleProvider = async (provider: Provider) => {
    if (providerLoading) return;
    // OAuth can't carry the role toggle through the provider redirect —
    // handle_new_user always defaults a fresh account to 'client', so stash
    // the chosen role for auth-context's applyPendingRole to claim once the
    // session lands (5-minute window, new accounts only).
    try {
      await AsyncStorage.setItem('fho_pending_role', role);
    } catch {
      /* storage blocked — role stays buyer */
    }
    setProviderLoading(provider);
    // A provider switched off in the dashboard fails only after the browser
    // round trip (or as a raw error page on the web); say so before that.
    if ((await providerEnabled(supabase, provider)) === false) {
      setProviderLoading(null);
      Alert.alert(t('common.error'), t('errors.providerUnavailable'));
      return;
    }
    const { error } = await signInWithProvider(provider);
    setProviderLoading(null);
    if (error) {
      Alert.alert(t('common.error'), friendlyAuthError(error, t));
    }
    // On success (native): the browser/credential sheet already returned a
    // session and onAuthStateChange swaps this screen away, so there's
    // nothing further to do here on the happy path.
  };

  if (authLoading) return null;

  // The recovery code signs the user in (verifyOtp), so the new-password step
  // must stay on screen with a user present; the dashboard follows once the
  // password is saved or the step is left.
  if (user && recoveryStep !== 'password') {
    const displayName = profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || '?';
    const initial = (displayName[0] ?? '?').toUpperCase();

    return (
      <GradientBackground>
        <SafeAreaView style={[styles.flex, readable]} edges={['top']}>
          {/* The signed-in dashboard used to carry its own title row with a
              duplicate theme toggle and language pill — the shared header
              provides both, so this screen now matches web's layout instead
              of running a parallel one. */}
          <AppHeader />
          <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarClearance }]} showsVerticalScrollIndicator={false}>
            <Text style={styles.topBarTitle} accessibilityRole="header">{t('common.profile')}</Text>

            {/* Matches web's .profile-card exactly. */}
            <View style={styles.profileCard}>
              {typeof profile?.avatar_url === 'string' && profile.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={styles.avatar} contentFit="cover" accessibilityLabel={displayName} />
              ) : (
                <LinearGradient colors={[colors.accent, colors.accentEnd]} style={styles.avatar}>
                  <Text style={styles.avatarText}>{initial}</Text>
                </LinearGradient>
              )}
              <Text style={styles.profileName}>{displayName}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>{isAgentAccount ? t('auth.agent') : t('auth.user')}</Text>
              </View>
              <Text style={styles.profileEmail}>{user.email}</Text>
            </View>

            {/* Matches web's .profile-stats — bordered 3-up bar. */}
            <View style={styles.statsBar}>
              <View style={[styles.statItem, styles.statItemBorder]}>
                <Text style={styles.statValue}>{stats.loading ? '–' : stats.saved}</Text>
                <Text style={styles.statLabel} numberOfLines={2}>{t('profile.statSaved')}</Text>
              </View>
              <View style={[styles.statItem, styles.statItemBorder]}>
                <Text style={styles.statValue}>{stats.loading ? '–' : stats.searches}</Text>
                <Text style={styles.statLabel} numberOfLines={2}>{t('profile.statSearches')}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.loading ? '–' : stats.third}</Text>
                <Text style={styles.statLabel} numberOfLines={2}>
                  {isAgentAccount ? t('profile.statListings') : t('profile.statViewings')}
                </Text>
              </View>
            </View>

            {/* Matches web's .profile-settings row list exactly — same rows,
                same order (Favorites, Messages, Saved Searches, Viewings, My
                Listings, [Agent Dashboard]). "New Listing" quick-action was
                dropped: web has no such button here, and the global + in the
                nav pill already covers it. */}
            <View style={styles.menuList}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => setEditOpen(true)}
                activeOpacity={0.7}>
                <MaterialIcons name="edit" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('profile.edit.title')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => setSecurityOpen(true)}
                activeOpacity={0.7}>
                <MaterialIcons name="lock-outline" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('security.row')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => setNotificationsOpen(true)}
                activeOpacity={0.7}>
                <MaterialIcons name="notifications-none" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('notifications.settings')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.push('/favorites' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="favorite-border" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('common.favorites')}</Text>
                {favoriteProperties.length > 0 && (
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>
                      {favoriteProperties.length > 9 ? '9+' : favoriteProperties.length}
                    </Text>
                  </View>
                )}
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.navigate('/messages' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="chat-bubble-outline" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('common.messages')}</Text>
                {unreadMessages > 0 && (
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>{unreadMessages > 9 ? '9+' : unreadMessages}</Text>
                  </View>
                )}
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.push('/saved-searches' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="bookmark-border" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('saved.kicker')}</Text>
                {stats.searches > 0 && (
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>{stats.searches > 9 ? '9+' : stats.searches}</Text>
                  </View>
                )}
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.push('/viewings' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="calendar-today" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('viewings.kicker')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              {/* Moved here from the two cards on Home (owner request 2026-12-01). */}
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.push('/wanted' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="person-search" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('wanted.homeTitle')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.push('/guide' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="flight-land" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('legal.buyingGuide')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.push('/mortgage' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="calculate" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('mortgage.title')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.push('/my-listings' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="home-work" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('listing.myListings')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <View style={styles.menuDivider} />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.menuRow}
                onPress={() => router.push('/blocked-users' as Href)}
                activeOpacity={0.7}>
                <MaterialIcons name="block" size={20} color={colors.textPrimary} />
                <Text style={styles.menuRowText}>{t('safety.blockedUsers')}</Text>
                <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              {isAgentAccount && (
                <>
                  <View style={styles.menuDivider} />
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuRow}
                    onPress={() => router.push('/agent-dashboard' as Href)}
                    activeOpacity={0.7}>
                    <MaterialIcons name="bar-chart" size={20} color={colors.textPrimary} />
                    <Text style={styles.menuRowText}>{t('agentDashboard.kicker')}</Text>
                    <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                </>
              )}
              {canModerate && (
                <>
                  <View style={styles.menuDivider} />
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuRow}
                    onPress={() => router.push('/moderation' as Href)}
                    activeOpacity={0.7}>
                    <MaterialIcons name="verified-user" size={20} color={colors.textPrimary} />
                    <Text style={styles.menuRowText}>{t('moderation.title')}</Text>
                    <MaterialIcons name="chevron-right" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* Signing out is one tap from a scroll — easy to hit by accident,
                and it costs the user their session. Confirm first. */}
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.signOutButton}
              onPress={() => setSignOutOpen(true)}
              activeOpacity={0.8}>
              <MaterialIcons name="logout" size={18} color={colors.signOut} />
              <Text style={styles.signOutText}>{t('common.signOut')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ busy: exporting }}
              style={styles.deleteAccountButton}
              onPress={handleDownloadData}
              activeOpacity={0.7}>
              <Text style={styles.legalLink}>{exporting ? t('account.downloadDataBusy') : t('account.downloadData')}</Text>
            </TouchableOpacity>
            {exportError && <Text style={styles.deleteErrorText}>{t('account.downloadDataFailed')}</Text>}

            {/* Store-required: the user must be able to start account deletion
                from inside the app. Deliberately the last item, plain text
                rather than a button, so it reads as deliberate and is hard to
                hit by accident — it is irreversible. */}
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.deleteAccountButton}
              onPress={() => { setDeleteError(false); setDeleteOpen(true); }}
              activeOpacity={0.7}>
              <Text style={styles.deleteAccountText}>{t('account.deleteAccount')}</Text>
            </TouchableOpacity>

            {/* Both stores require the Privacy Policy to be reachable from
                inside the app. The pages live on the website (lib/legal.ts). */}
            <View style={styles.legalRow}>
              <Text style={styles.legalLink} accessibilityRole="link" onPress={() => openLegal('privacy')}>
                {t('legal.privacyPolicy')}
              </Text>
              <Text style={styles.legalDot}>·</Text>
              <Text style={styles.legalLink} accessibilityRole="link" onPress={() => openLegal('terms')}>
                {t('legal.termsOfService')}
              </Text>
              {!IS_WEB && (
                <>
                  <Text style={styles.legalDot}>·</Text>
                  <Text style={styles.legalLink} accessibilityRole="link" onPress={openCredits}>
                    {t('site.footer.photoCredits')}
                  </Text>
                </>
              )}
              {/* Only the website stores anything in a browser. */}
              {IS_WEB && (
                <>
                  <Text style={styles.legalDot}>·</Text>
                  <Text style={styles.legalLink} accessibilityRole="link" onPress={() => router.push('/cookies' as Href)}>
                    {t('legal.cookiePolicy')}
                  </Text>
                </>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
        <EraButton />

        {notificationsOpen && (
          // Keyed by account: another person never sees, or saves over, the previous one's choices.
          <NotificationsSheet key={user.id} userId={user.id} onClose={() => setNotificationsOpen(false)} />
        )}

        {securityOpen && (
          // Keyed by account, so a password typed for one never shows for another.
          <ChangePasswordSheet key={user.id} user={user} onClose={() => setSecurityOpen(false)} />
        )}

        {editOpen && (
          <EditProfileSheet
            visible
            userId={user.id}
            profile={profile as ProfileFields | null}
            isAgent={isAgentAccount}
            onSaved={refreshProfile}
            onClose={() => setEditOpen(false)}
          />
        )}

        <BottomSheet
          visible={signOutOpen}
          onClose={() => setSignOutOpen(false)}
          heightRatio={0.32}>
          <View style={styles.confirmBody}>
            <View style={styles.confirmIcon}>
              <MaterialIcons name="logout" size={22} color={colors.signOut} />
            </View>
            <Text style={styles.confirmTitle}>{t('common.signOut')}</Text>
            <Text style={styles.confirmText}>{t('common.confirmSignOut')}</Text>
            <PrimaryCTA
              label={t('common.signOut')}
              icon={null}
              onPress={() => {
                setSignOutOpen(false);
                signOut();
              }}
            />
            <GhostBtn label={t('common.cancel')} onPress={() => setSignOutOpen(false)} />
          </View>
        </BottomSheet>

        <BottomSheet
          visible={deleteOpen}
          onClose={() => !deleting && setDeleteOpen(false)}
          heightRatio={0.42}>
          <View style={styles.confirmBody}>
            <View style={styles.confirmIcon}>
              <MaterialIcons name="delete-forever" size={22} color={colors.signOut} />
            </View>
            <Text style={styles.confirmTitle}>{t('account.deleteAccount')}</Text>
            <Text style={styles.confirmText}>{t('account.deleteConfirmBody')}</Text>
            {deleteError && (
              <Text style={styles.deleteErrorText}>{t('account.deleteFailed')}</Text>
            )}
            <PrimaryCTA
              label={deleting ? t('common.loading') : t('account.deleteConfirmCta')}
              icon={null}
              onPress={handleDeleteAccount}
            />
            <GhostBtn
              label={t('common.cancel')}
              onPress={() => !deleting && setDeleteOpen(false)}
            />
          </View>
        </BottomSheet>
      </GradientBackground>
    );
  }

  return (
    <View style={styles.flex}>
      {/* Web puts <DuskHero /> behind the signed-out auth screen — the dusk
          sky + lit skyline. The signed-in dashboard keeps GradientBackground,
          same split as web (DuskHero only renders on the auth branch). */}
      <DuskHero />
      <SafeAreaView style={[styles.flex, readable]} edges={['top']}>
        {/* Web shows its `.app-header` on every page including this one —
            wordmark, language, theme toggle. Mobile had only a bare floating
            language pill here, which is what stopped the two screens reading
            as the same product. `onDark` because this one sits over the
            DuskHero art in both themes. The account button web puts at the
            right is omitted: it navigates to /profile, which is this screen. */}
        <AppHeader onDark />

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[styles.authScrollContent, { paddingBottom: tabBarClearance }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            <View style={styles.authHeroBlock}>
              <View style={styles.kickerRow}>
                <View style={styles.kickerDash} />
                <Text style={styles.kickerOnDark}>
                  {isSignUp ? t('auth.kickerSignUp') : t('auth.kickerSignIn')}
                </Text>
              </View>
              {/* Three stacked serif lines with the middle one in orange
                  italic — "Your / next door / is open." — at the prototype's
                  48px/0.98. Each line is its own <Text> rather than one
                  wrapping paragraph, so the break points are fixed by the
                  copy instead of by the device width. */}
              <View accessibilityRole="header">
                <Text style={styles.authHeadline}>
                  {isSignUp ? t('auth.heroSignUpPre') : t('auth.heroSignInPre')}
                </Text>
                <Text style={[styles.authHeadline, styles.authHeadlineEm]}>
                  {isSignUp ? t('auth.heroSignUpEm') : t('auth.heroSignInEm')}
                </Text>
                <Text style={styles.authHeadline}>
                  {isSignUp ? t('auth.heroSignUpPost') : t('auth.heroSignInPost')}
                </Text>
              </View>
            </View>

            <View style={styles.authGlass}>
              <View style={styles.roleToggle}>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.roleBtn, role === 'client' && styles.roleBtnActive]}
                  onPress={() => setRole('client')}
                  activeOpacity={0.7}>
                  <MaterialIcons
                    name="person"
                    size={16}
                    color={role === 'client' ? '#fff' : 'rgba(255,255,255,0.85)'}
                  />
                  <Text style={[styles.roleBtnText, role === 'client' && styles.roleBtnTextActive]}>
                    {t('auth.roleClient')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.roleBtn, role === 'agent' && styles.roleBtnActive]}
                  onPress={() => setRole('agent')}
                  activeOpacity={0.7}>
                  <MaterialIcons
                    name="business-center"
                    size={16}
                    color={role === 'agent' ? '#fff' : 'rgba(255,255,255,0.85)'}
                  />
                  <Text style={[styles.roleBtnText, role === 'agent' && styles.roleBtnTextActive]}>
                    {t('auth.roleAgent')}
                  </Text>
                </TouchableOpacity>
              </View>

              {recoveryStep === 'email' ? (
                /* Password recovery, step A: which account. */
                <>
                  <Text style={styles.otpTitle} accessibilityRole="header">{t('auth.forgotTitle')}</Text>
                  <Text style={styles.otpSubtitle}>{t('auth.forgotSubtitle')}</Text>
                  <View style={styles.fieldRow}>
                    <MaterialIcons name="mail-outline" size={18} color="rgba(255,255,255,0.8)" style={styles.fieldIcon} />
                    <TextInput
                      style={styles.fieldInput}
                      placeholder={t('auth.email')}
                      placeholderTextColor="rgba(255,255,255,0.8)"
                      value={email}
                      onChangeText={setEmail}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      textContentType="emailAddress"
                      autoComplete="email"
                      accessibilityLabel={t('auth.email')}
                      onSubmitEditing={handleForgotPassword}
                      autoFocus
                    />
                  </View>
                  <TouchableOpacity accessibilityRole="button" onPress={handleForgotPassword} activeOpacity={0.85} disabled={resetSending}>
                    <LinearGradient colors={[colors.accent, colors.accentEnd]} style={styles.ctaPill}>
                      <Text style={styles.ctaPillText}>{resetSending ? t('common.loading') : t('auth.sendCode')}</Text>
                      <MaterialIcons name="arrow-forward" size={18} color="#fff" />
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button" onPress={() => setRecoveryStep(null)} style={styles.linkButton}>
                    <Text style={styles.linkButtonText}>{t('auth.backToSignIn')}</Text>
                  </TouchableOpacity>
                </>
              ) : recoveryStep === 'code' ? (
                /* Password recovery, step 1: the 6-digit code from the
                   recovery e-mail. Verified as type 'recovery', which yields
                   a real session — no deep link needed. */
                <>
                  <Text style={styles.otpTitle}>{t('auth.enterCode')}</Text>
                  <Text style={styles.otpSubtitle}>{t('auth.codeSentTo', { email })}</Text>
                  <OtpInput
                    value={otpCode}
                    error={otpError}
                    editable={!otpVerifying}
                    onChange={(next) => {
                      setOtpCode(next);
                      if (otpError) setOtpError(false);
                    }}
                    onComplete={handleVerifyRecovery}
                  />
                  {otpVerifying && <Text style={styles.otpSubtitle}>{t('common.loading')}</Text>}
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={handleResendRecovery}
                    style={styles.linkButton}
                    disabled={cooldown > 0 || resetSending}>
                    <Text style={[styles.linkButtonText, cooldown > 0 && styles.linkButtonTextMuted]}>
                      {cooldown > 0 ? t('auth.resendIn', { s: cooldown }) : t('auth.resendCode')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button" onPress={() => setRecoveryStep('email')} style={styles.linkButton}>
                    <Text style={styles.linkButtonText}>{t('common.back')}</Text>
                  </TouchableOpacity>
                </>
              ) : recoveryStep === 'password' ? (
                /* Password recovery, step 2: the recovery session is live, so
                   updateUser() is authorized to change the password. */
                <>
                  <Text style={styles.otpTitle}>{t('auth.recoveryTitle')}</Text>
                  <Text style={styles.otpSubtitle}>{t('auth.recoverySubtitle')}</Text>

                  <View style={styles.fieldRow}>
                    <MaterialIcons name="lock-outline" size={18} color="rgba(255,255,255,0.8)" style={styles.fieldIcon} />
                    <TextInput
                      style={styles.fieldInput}
                      placeholder={t('auth.newPassword')}
                      placeholderTextColor="rgba(255,255,255,0.8)"
                      value={newPassword}
                      onChangeText={setNewPassword}
                      secureTextEntry={!showPassword}
                      textContentType="newPassword"
                      autoComplete="new-password"
                      accessibilityLabel={t('auth.newPassword')}
                      editable={!loading}
                    />
                    <TouchableOpacity
                      style={styles.fieldEye}
                      onPress={() => setShowPassword((v) => !v)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}>
                      <MaterialIcons
                        name={showPassword ? 'visibility-off' : 'visibility'}
                        size={18}
                        color="rgba(255,255,255,0.8)"
                      />
                    </TouchableOpacity>
                  </View>

                  <PasswordChecklist password={newPassword} onDark />

                  <View style={styles.fieldRow}>
                    <MaterialIcons name="lock-outline" size={18} color="rgba(255,255,255,0.8)" style={styles.fieldIcon} />
                    <TextInput
                      style={styles.fieldInput}
                      placeholder={t('auth.confirmPassword')}
                      placeholderTextColor="rgba(255,255,255,0.8)"
                      value={confirmNewPassword}
                      onChangeText={setConfirmNewPassword}
                      secureTextEntry={!showPassword}
                      textContentType="newPassword"
                      autoComplete="new-password"
                      accessibilityLabel={t('auth.confirmPassword')}
                      editable={!loading}
                    />
                  </View>

                  <TouchableOpacity accessibilityRole="button" onPress={handleSetNewPassword} activeOpacity={0.85} disabled={loading}>
                    <LinearGradient colors={[colors.accent, colors.accentEnd]} style={styles.ctaPill}>
                      <Text style={styles.ctaPillText}>
                        {loading ? t('common.loading') : t('auth.updatePassword')}
                      </Text>
                      <MaterialIcons name="arrow-forward" size={18} color="#fff" />
                    </LinearGradient>
                  </TouchableOpacity>
                  {/* Leaving keeps the old password: signed in (the code did
                      that) if the recovery session is live, else the sign-in form. */}
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => {
                      setNewPassword('');
                      setConfirmNewPassword('');
                      setRecoveryStep(null);
                    }}
                    style={styles.linkButton}
                    disabled={loading}>
                    <Text style={styles.linkButtonText}>{t('common.back')}</Text>
                  </TouchableOpacity>
                </>
              ) : otpStep ? (
                /* Email-code step — mirrors web's 'enter-code' otpStep: the
                   card swaps to code entry rather than navigating away, and
                   verification fires automatically once 6 digits land (web
                   does the same from handleOtpChange, no submit button). */
                <>
                  {/* A sign-up gets the "Verify your email" step; an email
                      sign-in code keeps its own wording. */}
                  <Text style={styles.otpTitle} accessibilityRole="header">
                    {otpType === 'signup' ? t('auth.verifyEmailTitle') : t('auth.checkInbox')}
                  </Text>
                  <Text style={styles.otpSubtitle}>{t('auth.verifyEmailSubtitle')}</Text>
                  <Text style={styles.otpEmail}>{email}</Text>
                  <OtpInput
                    value={otpCode}
                    error={otpError}
                    editable={!otpVerifying}
                    onChange={(code) => {
                      setOtpCode(code);
                      if (otpError) setOtpError(false);
                    }}
                    // A full code waits for the Verify button, so the person
                    // can check it first (owner, 2026-12-05); the keyboard
                    // closes so the button is not hidden behind it.
                    onComplete={() => Keyboard.dismiss()}
                  />
                  {shownNotice && (
                    <Text
                      style={[styles.otpNotice, shownNotice.tone === 'error' && styles.otpNoticeError]}
                      accessibilityRole="alert"
                      accessibilityLiveRegion="polite">
                      {shownNotice.text}
                    </Text>
                  )}
                  {codeLeft != null && codeLeft > 0 && (
                    <Text style={styles.otpSubtitle}>
                      {t('auth.codeExpiresIn', { time: formatCountdown(codeLeft) })}
                    </Text>
                  )}
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ disabled: otpCode.length < OTP_LENGTH || otpVerifying || codeExpired }}
                    onPress={() => handleVerifyOtp(otpCode)}
                    activeOpacity={0.85}
                    disabled={otpCode.length < OTP_LENGTH || otpVerifying || codeExpired}
                    style={(otpCode.length < OTP_LENGTH || codeExpired) && styles.ctaDisabled}>
                    <LinearGradient colors={[colors.accent, colors.accentEnd]} style={styles.ctaPill}>
                      <Text style={styles.ctaPillText}>
                        {otpVerifying ? t('common.loading') : t('auth.verifyAccount')}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={handleResendOtp}
                    style={styles.linkButton}
                    disabled={cooldown > 0 || otpSending}>
                    <Text
                      style={[styles.linkButtonText, cooldown > 0 && styles.linkButtonTextMuted]}>
                      {cooldown > 0
                        ? t('auth.resendIn', { s: cooldown })
                        : t('auth.resendCode')}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.otpNotice}>{t('auth.spamHint')}</Text>
                  {otpType === 'signup' && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => {
                        setOtpStep(false);
                        setIsSignUp(false);
                      }}
                      style={styles.linkButton}>
                      <Text style={styles.linkButtonText}>{t('auth.signupCodeHint')}</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => {
                      forgetPendingCode();
                      setOtpStep(false);
                    }}
                    style={styles.linkButton}>
                    <Text style={styles.linkButtonText}>{t('common.back')}</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
              {isSignUp && (
                <View style={styles.fieldRow}>
                  <MaterialIcons name="person-outline" size={18} color="rgba(255,255,255,0.8)" style={styles.fieldIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder={t('auth.fullName')}
                    placeholderTextColor="rgba(255,255,255,0.8)"
                    value={fullName}
                    onChangeText={setFullName}
                    maxLength={PROFILE_LIMITS.full_name}
                    autoCapitalize="words"
                    textContentType="name"
                    autoComplete="name"
                    accessibilityLabel={t('auth.fullName')}
                  />
                </View>
              )}

              <View style={styles.fieldRow}>
                <MaterialIcons name="mail-outline" size={18} color="rgba(255,255,255,0.8)" style={styles.fieldIcon} />
                <TextInput
                  style={styles.fieldInput}
                  placeholder={t('auth.email')}
                  placeholderTextColor="rgba(255,255,255,0.8)"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType={isSignUp ? 'emailAddress' : 'username'}
                  autoComplete="email"
                  accessibilityLabel={t('auth.email')}
                  onSubmitEditing={emailFirst ? handleSendOtp : undefined}
                />
              </View>

              {!emailFirst && (
              <View style={styles.fieldRow}>
                <MaterialIcons name="lock-outline" size={18} color="rgba(255,255,255,0.8)" style={styles.fieldIcon} />
                <TextInput
                  style={styles.fieldInput}
                  placeholder={t('auth.password')}
                  placeholderTextColor="rgba(255,255,255,0.8)"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  textContentType={isSignUp ? 'newPassword' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  accessibilityLabel={t('auth.password')}
                />
                <TouchableOpacity
                  style={styles.fieldEye}
                  onPress={() => setShowPassword((v) => !v)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}>
                  <MaterialIcons
                    name={showPassword ? 'visibility-off' : 'visibility'}
                    size={18}
                    color="rgba(255,255,255,0.8)"
                  />
                </TouchableOpacity>
              </View>
              )}

              {isSignUp && <PasswordChecklist password={password} onDark />}

              {isSignUp && (
                <View style={styles.fieldRow}>
                  <MaterialIcons name="lock-outline" size={18} color="rgba(255,255,255,0.8)" style={styles.fieldIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder={t('auth.confirmPassword')}
                    placeholderTextColor="rgba(255,255,255,0.8)"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    textContentType="newPassword"
                    autoComplete="new-password"
                    accessibilityLabel={t('auth.confirmPassword')}
                  />
                </View>
              )}

              {isSignUp && role === 'agent' && (
                <View style={styles.fieldRow}>
                  <MaterialIcons name="business" size={18} color="rgba(255,255,255,0.8)" style={styles.fieldIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder={t('auth.officeName')}
                    placeholderTextColor="rgba(255,255,255,0.8)"
                    value={agencyName}
                    onChangeText={setAgencyName}
                    maxLength={PROFILE_LIMITS.agency_name}
                    autoCapitalize="words"
                    textContentType="organizationName"
                    autoComplete="organization"
                    accessibilityLabel={t('auth.officeName')}
                  />
                </View>
              )}

              {/* Prototype's row above the CTA: what the selected role gets
                  you on the left, a compact "Forgot?" on the right. Sign-in
                  only — there's nothing to recover while creating an account,
                  and the prototype's sign-up screen omits it too. */}
              {!isSignUp && (
                <View style={styles.accessRow}>
                  <Text style={styles.accessText} numberOfLines={2}>
                    {emailFirst ? t('auth.otpSubtitle') : role === 'agent' ? t('auth.accessAgent') : t('auth.accessClient')}
                  </Text>
                  {!emailFirst && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => setRecoveryStep('email')}
                      style={InlineTarget}
                      hitSlop={8}>
                      <Text style={styles.accessForgot}>{t('auth.forgotShort')}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {formError && (
                <View style={styles.formNotice} accessibilityRole="alert" accessibilityLiveRegion="polite">
                  <View style={styles.formNoticeRow}>
                    <MaterialIcons name="error-outline" size={18} color="#fff" />
                    <Text style={styles.formNoticeText}>{formError}</Text>
                  </View>
                  {((existingAccount && isSignUp) || (wrongPassword && !isSignUp)) && (
                    <>
                      <Text style={styles.formNoticeHint}>
                        {isSignUp ? t('auth.existingAccountHint') : t('auth.wrongPasswordHint')}
                      </Text>
                      <View style={styles.formNoticeActions}>
                        {isSignUp && (
                        <TouchableOpacity
                          accessibilityRole="button"
                          style={styles.formNoticeAction}
                          onPress={() => {
                            // Same address, the password form, nothing else kept.
                            setIsSignUp(false);
                            setUseEmailCode(false);
                            setPassword('');
                            setConfirmPassword('');
                            setFormError(null);
                            setExistingAccount(false);
                          }}>
                          <Text style={styles.formNoticeActionText}>{t('auth.signInThisEmail')}</Text>
                        </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          accessibilityRole="button"
                          style={styles.formNoticeAction}
                          onPress={() => {
                            setIsSignUp(false);
                            setFormError(null);
                            setExistingAccount(false);
                            setWrongPassword(false);
                            setRecoveryStep('email');
                          }}>
                          <Text style={styles.formNoticeActionText}>{t('auth.forgotPassword')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="button"
                          style={styles.formNoticeAction}
                          disabled={!!providerLoading}
                          onPress={() => handleProvider('google' as Provider)}>
                          <Text style={styles.formNoticeActionText}>{t('auth.continueWithGoogleFull')}</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}
                </View>
              )}

              <TouchableOpacity
                accessibilityRole="button"
                onPress={emailFirst ? handleSendOtp : handleAuth}
                activeOpacity={0.85}
                disabled={loading || otpSending}>
                <LinearGradient colors={[colors.accent, colors.accentEnd]} style={styles.ctaPill}>
                  {/* Prototype CTA copy: "Step inside" on sign-in,
                      "Create account" on sign-up — not the bare verbs. */}
                  <Text style={styles.ctaPillText}>
                    {loading || (emailFirst && otpSending)
                      ? t('common.loading')
                      : isSignUp
                        ? t('auth.createAccount')
                        : emailFirst
                          ? t('auth.continue')
                          : t('auth.stepInside')}
                  </Text>
                  <MaterialIcons name="arrow-forward" size={18} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>

              {/* Right under the main button: a new person must not have to
                  scroll past the other sign-in options to find how to join. */}
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setIsSignUp(!isSignUp);
                  setUseEmailCode(false);
                  setFormError(null);
                  setExistingAccount(false);
                  setWrongPassword(false);
                }}
                style={styles.linkButton}>
                <Text style={styles.linkButtonText}>
                  {isSignUp ? t('auth.hasAccount') : t('auth.noAccount')}{' '}
                  <Text style={styles.linkButtonTextStrong}>
                    {isSignUp ? t('common.signIn') : t('common.signUp')}
                  </Text>
                </Text>
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>{t('auth.signInWith')}</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Web's `.social-buttons` is a two-column grid (profile.css:192)
                  and the prototype's is the same 1fr 1fr pair — these were
                  stacked full-width here, which read as two primary actions
                  instead of one row of alternatives. */}
              <View
                style={styles.socialRow}
                onLayout={(e) => {
                  const w = Math.round(e.nativeEvent.layout.width);
                  setSocialRowWidth((prev) => (prev === w ? prev : w));
                }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.socialButton, socialOneColumn && styles.socialButtonFull]}
                  onPress={() => handleProvider('google' as Provider)}
                  activeOpacity={0.8}
                  disabled={!!providerLoading}>
                  <GoogleLogo size={18} />
                  {/* Full label, allowed to wrap to a second line — that's
                      what web does in the same half-width cell. */}
                  <Text style={styles.socialLabel} numberOfLines={1}>
                    {providerLoading === 'google' ? t('common.loading') : t('auth.continueWithGoogle')}
                  </Text>
                </TouchableOpacity>

                {/* Re-added per owner request 2026-08-18 (DECISIONS.md P2-G):
                    signInWithProvider/signInWithAppleNative already fully
                    support both. Supabase Dashboard still has both providers
                    toggled off as of this date (verified live).
                    What "fails" looks like differs by platform, verified live
                    on each rather than assumed:
                    - True native (iOS/Android): WebBrowser.openAuthSessionAsync
                      returns control to JS either way, so a disabled provider
                      surfaces as this screen's own friendly generic-error
                      Alert — friendlyAuthError's specific-message map doesn't
                      match this particular Error's wording, but the fallback
                      is still a localized message, never raw text.
                    - Expo running as a web target (Platform.OS === 'web'
                      branch) and the true Vite web app: identical rough edge
                      to each other — signInWithOAuth does a full-page
                      navigation to Supabase's /authorize endpoint rather than
                      a fetchable request, so a disabled provider's raw JSON
                      400 replaces the page before any app code runs. Not
                      fixable from in-app error handling; goes away once the
                      Dashboard config lands.
                    2026-11-13 (AUDIT-001): Apple is hidden behind
                    APPLE_SIGN_IN_ENABLED until the provider is on, since the
                    button could only fail. LinkedIn is on live. */}
                {APPLE_SIGN_IN_ENABLED && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.socialButton, socialOneColumn && styles.socialButtonFull]}
                    onPress={() => handleProvider('apple' as Provider)}
                    activeOpacity={0.8}
                    disabled={!!providerLoading}>
                    <Ionicons name="logo-apple" size={19} color="#f5f0e8" />
                    <Text style={styles.socialLabel} numberOfLines={1}>
                      {providerLoading === 'apple' ? t('common.loading') : t('auth.continueWithApple')}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.socialButton, socialOneColumn && styles.socialButtonFull]}
                  onPress={() => handleProvider('linkedin_oidc' as Provider)}
                  activeOpacity={0.8}
                  disabled={!!providerLoading}>
                  <Ionicons name="logo-linkedin" size={18} color="#0A66C2" />
                  <Text style={styles.socialLabel} numberOfLines={1}>
                    {providerLoading === 'linkedin_oidc' ? t('common.loading') : t('auth.continueWithLinkedIn')}
                  </Text>
                </TouchableOpacity>

                {EMAIL_SENDING_ENABLED && <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.socialButton, socialOneColumn && styles.socialButtonFull]}
                  onPress={
                    isSignUp
                      ? handleSendOtp
                      : () => {
                          setUseEmailCode(!useEmailCode);
                          setFormError(null);
                        }
                  }
                  activeOpacity={0.8}
                  accessibilityLabel={emailFirst ? t('auth.usePassword') : t('auth.signInWithEmail')}
                  disabled={otpSending}>
                  {/* Was colors.textPrimary — near-black in the light theme,
                      which made the icon vanish against the dark glass card.
                      The card is dark in both themes, so this is fixed cream
                      like its own label. */}
                  <MaterialIcons name={emailFirst ? 'lock-outline' : 'mail-outline'} size={18} color="#f5f0e8" />
                  <Text style={styles.socialLabel} numberOfLines={1}>
                    {emailFirst ? t('auth.usePassword') : otpSending ? t('common.loading') : t('auth.emailCode')}
                  </Text>
                </TouchableOpacity>}
              </View>

              {/* Reachable before signing up too: this is where people
                  decide whether to hand over their details. */}
              <View style={[styles.legalRow, styles.legalRowAuth]}>
                <Text style={[styles.legalLink, styles.legalLinkAuth]} accessibilityRole="link" onPress={() => openLegal('privacy')}>
                  {t('legal.privacyPolicy')}
                </Text>
                <Text style={[styles.legalDot, styles.legalLinkAuth]}>·</Text>
                <Text style={[styles.legalLink, styles.legalLinkAuth]} accessibilityRole="link" onPress={() => openLegal('terms')}>
                  {t('legal.termsOfService')}
                </Text>
                {!IS_WEB && (
                  <>
                    <Text style={[styles.legalDot, styles.legalLinkAuth]}>·</Text>
                    <Text style={[styles.legalLink, styles.legalLinkAuth]} accessibilityRole="link" onPress={openCredits}>
                      {t('site.footer.photoCredits')}
                    </Text>
                  </>
                )}
              </View>
              {/* Apple 5.1.1(v): browsing homes needs no account, so the
                  sign-in screen the app opens on lets people skip it. */}
              {atLaunch ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={leaveStart}
                  style={styles.browseButton}
                  hitSlop={8}>
                  <Text style={styles.browseText}>{t('auth.browseWithoutAccount')}</Text>
                </TouchableOpacity>
              ) : null}
                </>
              )}
            </View>
          </ScrollView>
          <KeyboardDoneBar />
        </KeyboardAvoidingView>
      </SafeAreaView>

    </View>
  );
}

const createStyles = (colors: AtticoPalette) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  flex: {
    flex: 1,
  },
  // 16 below the header's line, as on the other screens.
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 110,
  },
  topBarTitle: {
    marginBottom: 12,
    fontFamily: Fonts?.serif,
    fontSize: 20,
    color: colors.textPrimary,
  },

  // Matches web's .profile-card exactly.
  profileCard: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarText: {
    fontFamily: Fonts?.serifSemiBold,
    fontSize: 24,
    color: '#fff',
  },
  profileName: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    color: colors.textPrimary,
  },
  roleBadge: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.accentTint,
  },
  roleBadgeText: {
    fontFamily: Fonts?.monoMedium,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.accentText,
  },
  profileEmail: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Matches web's .profile-stats exactly.
  statsBar: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    paddingVertical: 16,
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statItemBorder: {
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  statValue: {
    fontFamily: Fonts?.serif,
    fontSize: 20,
    color: colors.textPrimary,
  },
  // Long words (Russian, German) in a ~100px column: two lines, centred,
  // never broken mid-word by wide letter-spacing.
  statLabel: {
    fontFamily: Fonts?.mono,
    fontSize: 12,
    letterSpacing: 0.5,
    textAlign: 'center',
    paddingHorizontal: 4,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },

  // Matches web's .profile-settings / .profile-row exactly.
  menuList: {
    backgroundColor: colors.primaryLight,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  menuRowText: {
    flex: 1,
    fontSize: 15,
    fontFamily: Fonts.sansMedium,
    color: colors.textPrimary,
  },
  menuBadge: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Ink on the orange (6.5:1); white was 2.9:1.
  menuBadgeText: {
    fontFamily: Fonts?.monoMedium,
    fontSize: 12,
    color: Site.onAccent,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.border,
  },

  // Matches web's .profile-signout exactly.
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: colors.signOut,
  },
  signOutText: {
    fontSize: 15,
    fontFamily: Fonts.sansSemiBold,
    color: colors.signOut,
  },
  // Deliberately quieter than Sign out: a plain, unboxed text link at the very
  // bottom. Deleting an account is irreversible, so it should take intent to
  // find rather than sitting there as a second red button to mis-tap.
  deleteAccountButton: {
    alignSelf: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  deleteAccountText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
  deleteErrorText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: colors.signOut,
    textAlign: 'center',
  },
  legalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
  },
  // 12px text; the vertical padding makes a ~44px tap row instead of 14px.
  legalLink: {
    paddingVertical: 14,
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
  legalDot: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: colors.textFaint,
  },
  // The signed-out card is dark glass in both themes, like linkButtonText.
  legalRowAuth: {
    paddingTop: 12,
    paddingBottom: 0,
  },
  legalLinkAuth: {
    color: 'rgba(255,255,255,0.9)',
  },
  // "Browse without an account" under the sign-in card, when it is the
  // app's first screen.
  browseButton: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginTop: 8,
  },
  browseText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
    color: '#fff',
    textDecorationLine: 'underline',
  },

  // ─── Auth (signed-out) screen — matches web's .auth-screen family ───
  // Centered, not flex-end — pinning to the bottom with no hero illustration
  // above it (GradientBackground has no artwork) left a large empty block
  // at the top with nothing to justify it visually.
  authScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 110,
  },
  authHeroBlock: {
    marginBottom: 20,
  },
  // Email-code step — mirrors web's .auth-title / .auth-subtitle inside the
  // otpStep card.
  otpTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 20,
    color: '#fff',
    textAlign: 'center',
  },
  otpSubtitle: {
    fontFamily: Fonts?.sans,
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
  },
  otpEmail: {
    fontFamily: Fonts?.sansBold,
    fontSize: 14,
    color: '#fff',
    textAlign: 'center',
  },
  // The card is dark in both themes, so these are fixed rather than themed.
  otpNotice: {
    fontFamily: Fonts?.sans,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  otpNoticeError: {
    color: '#ffb4a8',
  },
  // The form's error: a solid panel, so it reads on any part of the gradient.
  formNotice: {
    backgroundColor: 'rgba(16,10,8,0.62)',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255,180,168,0.6)',
    padding: 12,
    gap: 8,
  },
  formNoticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  formNoticeText: {
    flex: 1,
    fontFamily: Fonts?.sansBold,
    fontSize: 14,
    lineHeight: 20,
    color: '#fff',
  },
  formNoticeHint: {
    fontFamily: Fonts?.sans,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.88)',
  },
  formNoticeActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  formNoticeAction: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    justifyContent: 'center',
  },
  formNoticeActionText: {
    fontFamily: Fonts?.sansBold,
    fontSize: 13,
    color: '#fff',
  },
  ctaDisabled: {
    opacity: 0.5,
  },

  // Sign-out confirmation sheet.
  confirmBody: {
    paddingHorizontal: 24,
    paddingTop: 8,
    gap: 12,
  },
  confirmIcon: {
    alignSelf: 'center',
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(220,53,69,0.12)',
  },
  confirmTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 20,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  confirmText: {
    fontFamily: Fonts?.sans,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  kickerDash: {
    width: 14,
    height: 1,
    backgroundColor: colors.accentLight,
  },
  kickerOnDark: {
    fontFamily: Fonts?.monoMedium,
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.9)',
  },
  // Prototype's hero: serif 48px / line-height 0.98 / letter-spacing -0.03em.
  authHeadline: {
    fontFamily: Fonts?.serif,
    fontSize: 48,
    lineHeight: 47,
    letterSpacing: -1.44,
    color: '#f5f0e8',
  },
  // The emphasised middle line — italic, --fho-orange-soft. These are static
  // per-weight font files, so the italic has to come from the italic family
  // rather than a fontStyle override on the upright one.
  authHeadlineEm: {
    fontFamily: Fonts?.serifItalic,
    color: colors.accentLight,
  },

  authGlass: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 24,
    padding: 20,
    gap: 12,
  },
  roleToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
    padding: 3,
  },
  roleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 999,
  },
  roleBtnActive: {
    // White label on it: accentSolid keeps 4.5:1 (Lighthouse, 2026-12-04).
    backgroundColor: colors.accentSolid,
  },
  roleBtnText: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
    color: 'rgba(255,255,255,0.9)',
  },
  roleBtnTextActive: {
    color: '#fff',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldIcon: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
  },
  fieldInput: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 14,
    paddingLeft: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: '#f5f0e8',
    fontFamily: Fonts.sans,
    fontSize: 14,
  },
  fieldEye: {
    position: 'absolute',
    right: 12,
    padding: 4,
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 999,
  },
  ctaPillText: {
    fontSize: 15,
    fontFamily: Fonts.sansBold,
    color: '#fff',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  dividerText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
  },
  // Prototype's role-context / "Forgot?" row: 12.5px, space-between, 4px
  // inset so it lines up with the fields rather than the card edge.
  accessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 4,
  },
  accessText: {
    // Shrinks so the longer translations (sq, ru) wrap instead of shoving
    // "Forgot?" off the card.
    flexShrink: 1,
    fontFamily: Fonts?.sans,
    fontSize: 13,
    color: 'rgba(255,235,210,0.95)',
  },
  accessForgot: {
    fontFamily: Fonts?.sansBold,
    fontSize: 13,
    color: '#fff',
    textDecorationLine: 'underline',
  },

  // Web's .social-buttons: `grid-template-columns: 1fr 1fr; gap: 8px`.
  // Web's `.social-buttons` is a CSS grid, 1fr 1fr — 4 buttons wrap into a
  // clean 2x2. `flex: 1` on the button doesn't wrap predictably, so this
  // uses a percentage width against a wrapping row instead, same effect.
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  // Every button the same height with its label on one line: the long
  // email-code label wrapped to 2-4 lines and made its row taller than the
  // first (60px vs 45px on a phone, 96px on a 280px Fold cover screen).
  socialButton: {
    width: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  // Under 300px of card (a Fold cover screen) the labels no longer fit two
  // across, so each button takes its own row.
  socialButtonFull: {
    width: '100%',
  },
  socialLabel: {
    // Shrinks and wraps inside the half-width cell instead of overflowing it.
    flexShrink: 1,
    fontFamily: Fonts?.sansMedium,
    fontSize: 13,
    color: '#f5f0e8',
  },
  // Same position as a 4px top padding, with a target tall enough to tap.
  linkButton: {
    alignItems: 'center',
    paddingTop: 12,
    marginTop: -8,
    paddingBottom: 12,
    marginBottom: -12,
  },
  linkButtonText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
  },
  // "Sign up" is how a new person gets in: white and underlined, because
  // orange on this gradient's orange end could hardly be read.
  linkButtonTextStrong: {
    color: '#fff',
    fontFamily: Fonts.sansBold,
    textDecorationLine: 'underline',
  },
  // Resend link while the 30s lock is counting down.
  linkButtonTextMuted: {
    color: 'rgba(255,255,255,0.7)',
  },

});
