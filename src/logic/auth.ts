import type { DietaryTag, VolunteerCandidate } from '../types';

export type AccountRolePref = 'donor' | 'volunteer' | 'hub' | 'neighbour';

export interface UserAccount {
  id: string;
  isGuest: boolean;
  displayName: string;
  identifier?: string;
  passwordHash?: string;
  kitchenName?: string;
  preferredRole?: AccountRolePref;
  dietaryPrefs: DietaryTag[];
  vehicle: VolunteerCandidate['vehicle'];
  createdAtMs: number;
}

const ACCOUNTS_KEY = 'plate_relay_accounts_v1';
const GUEST_PROFILES_KEY = 'plate_relay_guests_v1';
const LEGACY_GUEST_KEY = 'plate_relay_guest_user_v1';
const TAB_SESSION_USER_KEY = 'plate_relay_tab_user_id_v1';

async function hashPassword(password: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(`plate-relay:${password}`);
      const buf = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback for non-secure contexts
  }
  let hash = 0;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return `fb-${Math.abs(hash).toString(16)}`;
}

function loadAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserAccount[]) : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: UserAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore storage errors
  }
}

function loadGuests(): UserAccount[] {
  try {
    const raw = localStorage.getItem(GUEST_PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as UserAccount[];
    }
    const legacyRaw = localStorage.getItem(LEGACY_GUEST_KEY);
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw) as UserAccount;
      if (parsedLegacy?.id && parsedLegacy?.displayName) {
        return [{ ...parsedLegacy, isGuest: true }];
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function saveGuests(guests: UserAccount[]): void {
  try {
    // Keep up to 20 most recent individual guest profiles locally
    localStorage.setItem(GUEST_PROFILES_KEY, JSON.stringify(guests.slice(0, 20)));
  } catch {
    // ignore
  }
}

function setTabActiveUserId(id: string): void {
  try {
    sessionStorage.setItem(TAB_SESSION_USER_KEY, id);
  } catch {
    // ignore sessionStorage failure
  }
}

function getTabActiveUserId(): string | null {
  try {
    return sessionStorage.getItem(TAB_SESSION_USER_KEY);
  } catch {
    return null;
  }
}

export function createNewGuestSession(): UserAccount {
  const existing = loadGuests();
  const usedIds = new Set(existing.map((g) => g.id));
  let tag = String(Math.floor(1000 + Math.random() * 8999));
  let attempts = 0;
  while (usedIds.has(`guest-${tag}`) && attempts < 10) {
    tag = String(Math.floor(1000 + Math.random() * 8999));
    attempts += 1;
  }
  const uniqueSuffix = attempts >= 10 ? `-${Date.now().toString().slice(-3)}` : '';
  const guest: UserAccount = {
    id: `guest-${tag}${uniqueSuffix}`,
    isGuest: true,
    displayName: `Guest #${tag}`,
    dietaryPrefs: [],
    vehicle: 'Scooter',
    createdAtMs: Date.now(),
  };
  saveGuests([guest, ...existing]);
  setTabActiveUserId(guest.id);
  return guest;
}

export function getInitialSessionUser(): UserAccount {
  const tabId = getTabActiveUserId();
  if (tabId) {
    const registered = loadAccounts().find((a) => a.id === tabId);
    if (registered) return registered;
    const guest = loadGuests().find((g) => g.id === tabId);
    if (guest) return guest;
  }
  // Every new tab/browser window receives its own unique individual Guest identity
  return createNewGuestSession();
}

export function listLocalProfiles(): UserAccount[] {
  return [...loadAccounts(), ...loadGuests()];
}

export function switchActiveSessionUser(user: UserAccount): UserAccount {
  setTabActiveUserId(user.id);
  return user;
}

export async function signUpAccount(input: {
  displayName: string;
  identifier: string;
  password: string;
  kitchenName?: string;
  preferredRole?: AccountRolePref;
  dietaryPrefs?: DietaryTag[];
  vehicle?: VolunteerCandidate['vehicle'];
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const cleanName = input.displayName.trim();
  const cleanId = input.identifier.trim().toLowerCase();

  if (!cleanName) {
    return { ok: false, error: 'Please enter your name.' };
  }
  if (!cleanId || cleanId.length < 3) {
    return { ok: false, error: 'Please enter a valid email or phone number.' };
  }
  if (input.password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const accounts = loadAccounts();
  const existingLocal = accounts.find((a) => a.identifier === cleanId);
  if (existingLocal) {
    return {
      ok: false,
      error: 'An account with this email/phone already exists. Try signing in instead.',
    };
  }

  const passwordHash = await hashPassword(input.password);
  const newUser: UserAccount = {
    id: `user-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
    isGuest: false,
    displayName: cleanName,
    identifier: cleanId,
    passwordHash,
    kitchenName: input.kitchenName?.trim() || undefined,
    preferredRole: input.preferredRole,
    dietaryPrefs: input.dietaryPrefs || [],
    vehicle: input.vehicle || 'Scooter',
    createdAtMs: Date.now(),
  };

  try {
    const serverRes = await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'signup', user: newUser }),
    });
    if (serverRes.status === 409) {
      return {
        ok: false,
        error: 'An account with this email/phone already exists. Try signing in instead.',
      };
    }
    if (serverRes.ok) {
      const data = (await serverRes.json()) as { user?: UserAccount };
      const finalUser = data.user || newUser;
      saveAccounts([finalUser, ...accounts]);
      setTabActiveUserId(finalUser.id);
      return { ok: true, user: finalUser };
    }
  } catch {
    // Offline/static fallback — continue saving locally
  }

  saveAccounts([newUser, ...accounts]);
  setTabActiveUserId(newUser.id);

  return { ok: true, user: newUser };
}

export async function signInAccount(
  identifier: string,
  password: string
): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const cleanId = identifier.trim().toLowerCase();
  if (!cleanId || !password) {
    return { ok: false, error: 'Enter your email/phone and password.' };
  }

  const accounts = loadAccounts();
  const hash = await hashPassword(password);
  const matchedLocal = accounts.find((a) => a.identifier === cleanId);
  if (matchedLocal) {
    if (matchedLocal.passwordHash !== hash) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    setTabActiveUserId(matchedLocal.id);
    return { ok: true, user: matchedLocal };
  }

  try {
    const serverRes = await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'signin', identifier: cleanId, passwordHash: hash }),
    });
    if (serverRes.ok) {
      const data = (await serverRes.json()) as { user?: UserAccount };
      if (data.user) {
        saveAccounts([data.user, ...accounts.filter((a) => a.id !== data.user!.id)]);
        setTabActiveUserId(data.user.id);
        return { ok: true, user: data.user };
      }
    } else if (serverRes.status === 401) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
  } catch {
    // offline fallback
  }

  return { ok: false, error: 'No account found with that email or phone.' };
}

export function updateAccountProfile(
  user: UserAccount,
  patch: Partial<
    Pick<UserAccount, 'displayName' | 'kitchenName' | 'preferredRole' | 'dietaryPrefs' | 'vehicle'>
  >
): UserAccount {
  const updated: UserAccount = {
    ...user,
    ...patch,
  };
  if (user.isGuest) {
    const guests = loadGuests();
    const exists = guests.some((g) => g.id === user.id);
    const next = exists
      ? guests.map((g) => (g.id === user.id ? updated : g))
      : [updated, ...guests];
    saveGuests(next);
    return updated;
  }

  const accounts = loadAccounts();
  const next = accounts.map((a) => (a.id === user.id ? updated : a));
  saveAccounts(next);
  return updated;
}

export function signOutToGuest(): UserAccount {
  return createNewGuestSession();
}
