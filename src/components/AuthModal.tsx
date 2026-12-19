import React, { useEffect, useRef, useState } from 'react';
import { X, UserCircle, SignOut, CheckCircle, ArrowsLeftRight } from '@phosphor-icons/react';
import type { DietaryTag, VolunteerCandidate } from '../types';
import {
  createNewGuestSession,
  listLocalProfiles,
  signInAccount,
  signOutToGuest,
  signUpAccount,
  switchActiveSessionUser,
  updateAccountProfile,
  type AccountRolePref,
  type UserAccount,
} from '../logic/auth';
import { useLanguageCopy } from '../logic/languageContext';

interface AuthModalProps {
  isOpen: boolean;
  currentUser: UserAccount;
  defaultRole?: AccountRolePref;
  onClose: () => void;
  onAuthSuccess: (user: UserAccount, message: string) => void;
  activeDeliveryCount: number;
  onCancelAllDeliveries: () => void;
}

const ALL_DIETARY: DietaryTag[] = ['Veg', 'Non-Veg', 'Halal', 'No Beef', 'No Pork', 'Dairy-Free'];

const ROLE_LABELS: { id: AccountRolePref; label: string }[] = [
  { id: 'donor', label: 'Share Food' },
  { id: 'volunteer', label: 'Deliver Food' },
  { id: 'hub', label: 'Hub Helper' },
  { id: 'neighbour', label: 'Pick Up a Meal' },
];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  currentUser,
  defaultRole,
  onClose,
  onAuthSuccess,
  activeDeliveryCount,
  onCancelAllDeliveries,
}) => {
  const { copy, translate } = useLanguageCopy();
  const [tab, setTab] = useState<'guest' | 'signup' | 'signin'>('signup');
  const [guestNameInput, setGuestNameInput] = useState(currentUser.displayName);
  const [displayName, setDisplayName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [kitchenName, setKitchenName] = useState('');
  const [preferredRole, setPreferredRole] = useState<AccountRolePref>(defaultRole || 'donor');
  const [vehicle, setVehicle] = useState<VolunteerCandidate['vehicle']>(currentUser.vehicle || 'Scooter');
  const [dietaryPrefs, setDietaryPrefs] = useState<DietaryTag[]>(currentUser.dietaryPrefs || []);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmCancelAll, setConfirmCancelAll] = useState(false);

  const closeRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const wasOpenRef = useRef(false);
  const prevUserIdRef = useRef(currentUser.id);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    const userChanged = prevUserIdRef.current !== currentUser.id;
    wasOpenRef.current = isOpen;
    prevUserIdRef.current = currentUser.id;

    if (!isOpen) return;

    if (justOpened || userChanged) {
      setErrorMsg(null);
      setSubmitting(false);
      if (!currentUser.isGuest) {
        setDisplayName(currentUser.displayName);
        setKitchenName(currentUser.kitchenName || '');
        setPreferredRole(currentUser.preferredRole || defaultRole || 'donor');
        setVehicle(currentUser.vehicle || 'Scooter');
        setDietaryPrefs(currentUser.dietaryPrefs || []);
      } else {
        setGuestNameInput(currentUser.displayName);
        setKitchenName(currentUser.kitchenName || '');
        setPreferredRole(currentUser.preferredRole || defaultRole || 'donor');
        setVehicle(currentUser.vehicle || 'Scooter');
        setDietaryPrefs(currentUser.dietaryPrefs || []);
      }
    }

    const prev = document.activeElement as HTMLElement | null;
    const timer = justOpened
      ? window.setTimeout(() => closeRef.current?.focus(), 10)
      : undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      prev?.focus();
    };
  }, [isOpen, currentUser, defaultRole]);

  if (!isOpen) return null;

  const toggleDiet = (tag: DietaryTag) => {
    setDietaryPrefs((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await signUpAccount({
        displayName,
        identifier,
        password,
        kitchenName,
        preferredRole,
        dietaryPrefs,
        vehicle,
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setPassword('');
      onAuthSuccess(res.user, `Welcome, ${res.user.displayName}! Your account is ready.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await signInAccount(identifier, password);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setPassword('');
      onAuthSuccess(res.user, `Welcome back, ${res.user.displayName}!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const rawName = currentUser.isGuest ? guestNameInput : displayName;
    if (!rawName.trim()) {
      setErrorMsg(translate('Name cannot be empty.'));
      return;
    }
    const updated = updateAccountProfile(currentUser, {
      displayName: rawName.trim(),
      kitchenName: kitchenName.trim() || undefined,
      preferredRole,
      vehicle,
      dietaryPrefs,
    });
    onAuthSuccess(
      updated,
      currentUser.isGuest
        ? `Saved guest profile as ${updated.displayName}.`
        : 'Profile updated.'
    );
  };

  const handleSignOut = () => {
    const guest = signOutToGuest();
    onAuthSuccess(guest, `Started new ${guest.displayName} session.`);
  };

  const handleNewGuest = () => {
    const guest = createNewGuestSession();
    onAuthSuccess(guest, `Created individual session: ${guest.displayName}.`);
  };

  const handleSwitchProfile = (target: UserAccount) => {
    const switched = switchActiveSessionUser(target);
    onAuthSuccess(switched, `Switched to ${switched.displayName}.`);
  };

  const otherProfiles = listLocalProfiles().filter((p) => p.id !== currentUser.id).slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1f1b16]/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pr-modal-enter w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-[#fdfbf7] rounded-t-2xl sm:rounded-2xl border border-[#1f1b16]/15 p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCircle className="w-7 h-7 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
            <div>
              <h2 id="auth-modal-title" className="text-lg font-medium text-[#1f1b16]">
                {currentUser.isGuest ? copy.modals.authGuestTitle : currentUser.displayName}
              </h2>
              <p className="text-xs text-[#5e554a]">
                {currentUser.isGuest
                  ? `${currentUser.displayName} · ${copy.roles.guestSubtitle}`
                  : currentUser.identifier}
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={copy.modals.close}
            className="h-11 w-11 inline-flex items-center justify-center rounded-[10px] text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16]"
          >
            <X className="w-4 h-4" weight="regular" />
          </button>
        </div>

        {currentUser.isGuest ? (
          <>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#efe9df] border border-[#1f1b16]/10" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signup'}
                onClick={() => {
                  setTab('signup');
                  setErrorMsg(null);
                }}
                className={`h-10 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  tab === 'signup'
                    ? 'bg-[#15693b] text-[#fdfbf7]'
                    : 'text-[#5e554a] hover:text-[#1f1b16]'
                }`}
              >
                {copy.modals.authTabSignup}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signin'}
                onClick={() => {
                  setTab('signin');
                  setErrorMsg(null);
                }}
                className={`h-10 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  tab === 'signin'
                    ? 'bg-[#15693b] text-[#fdfbf7]'
                    : 'text-[#5e554a] hover:text-[#1f1b16]'
                }`}
              >
                {copy.modals.authTabSignin}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'guest'}
                onClick={() => {
                  setTab('guest');
                  setErrorMsg(null);
                }}
                className={`h-10 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  tab === 'guest'
                    ? 'bg-[#15693b] text-[#fdfbf7]'
                    : 'text-[#5e554a] hover:text-[#1f1b16]'
                }`}
              >
                {copy.modals.authTabGuest}
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 text-xs text-[#7f1d1d]">
                {translate(errorMsg)}
              </div>
            )}

            {tab === 'guest' ? (
              <form onSubmit={handleSaveProfile} className="space-y-3.5">
                <p className="text-xs text-[#5e554a] leading-relaxed">
                  {translate('You are signed in as an independent individual')} (<span className="font-mono text-[#1f1b16]">{currentUser.id}</span>). {translate('Customize your guest name, vehicle, or kitchen below without a password:')}
                </p>

                <div>
                  <label htmlFor="guest-name-input" className="block text-xs font-medium text-[#5e554a] mb-1">
                    {copy.modals.guestDisplayName}
                  </label>
                  <input
                    id="guest-name-input"
                    type="text"
                    value={guestNameInput}
                    onChange={(e) => setGuestNameInput(e.target.value)}
                    placeholder={translate("e.g. Guest #4821 or Kavi")}
                    className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="guest-role" className="block text-xs font-medium text-[#5e554a] mb-1">
                      {copy.modals.usualRoleLabel}
                    </label>
                    <select
                      id="guest-role"
                      value={preferredRole}
                      onChange={(e) => setPreferredRole(e.target.value as AccountRolePref)}
                      className="w-full h-11 px-2.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-xs"
                    >
                      {ROLE_LABELS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {copy.roles.names[r.id]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="guest-vehicle" className="block text-xs font-medium text-[#5e554a] mb-1">
                      {copy.modals.vehicleLabel}
                    </label>
                    <select
                      id="guest-vehicle"
                      value={vehicle}
                      onChange={(e) => setVehicle(e.target.value as VolunteerCandidate['vehicle'])}
                      className="w-full h-11 px-2.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-xs"
                    >
                      <option value="Scooter">{translate('Scooter')}</option>
                      <option value="Bicycle">{translate('Bicycle')}</option>
                      <option value="Car">{translate('Car')}</option>
                      <option value="Walking">{translate('Walking')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="guest-kitchen" className="block text-xs font-medium text-[#5e554a] mb-1">
                    {copy.modals.kitchenOrgLabel}
                  </label>
                  <input
                    id="guest-kitchen"
                    type="text"
                    value={kitchenName}
                    onChange={(e) => setKitchenName(e.target.value)}
                    placeholder={translate("e.g. Green Spoon Kitchen")}
                    className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-xs"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#5e554a] mb-1.5">{translate('Food preferences')}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_DIETARY.map((tag) => {
                      const active = dietaryPrefs.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleDiet(tag)}
                          className={`h-8 px-2.5 rounded-md text-xs font-medium border ${
                            active
                              ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                              : 'bg-[#f7f4ee] text-[#5e554a] border-[#1f1b16]/10'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {copy.donorExtra.dietary[tag]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="pr-btn w-full h-11 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
                >
                  {copy.modals.saveGuestBtn}
                </button>
              </form>
            ) : tab === 'signup' ? (
              <form onSubmit={(e) => void handleSignUp(e)} className="space-y-3.5">
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-medium text-[#5e554a] mb-1">
                    {copy.modals.fullName}
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={translate("e.g. Amara Silva")}
                    className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="signup-id" className="block text-xs font-medium text-[#5e554a] mb-1">
                    {copy.modals.contactLabel}
                  </label>
                  <input
                    id="signup-id"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={translate("e.g. amara@example.com or 0771234567")}
                    className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="signup-pw" className="block text-xs font-medium text-[#5e554a] mb-1">
                    {copy.modals.passwordLabel}
                  </label>
                  <input
                    id="signup-pw"
                    type="password"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="····"
                    className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="signup-role" className="block text-xs font-medium text-[#5e554a] mb-1">
                      {copy.modals.usualRoleLabel}
                    </label>
                    <select
                      id="signup-role"
                      value={preferredRole}
                      onChange={(e) => setPreferredRole(e.target.value as AccountRolePref)}
                      className="w-full h-11 px-2.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-xs"
                    >
                      {ROLE_LABELS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {copy.roles.names[r.id]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="signup-kitchen" className="block text-xs font-medium text-[#5e554a] mb-1">
                      {copy.modals.kitchenOrgLabel}
                    </label>
                    <input
                      id="signup-kitchen"
                      type="text"
                      value={kitchenName}
                      onChange={(e) => setKitchenName(e.target.value)}
                      placeholder={translate("e.g. Cinnamon Café")}
                      className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#5e554a] mb-1.5">
                    {copy.donorExtra.foodLabels}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_DIETARY.map((tag) => {
                      const active = dietaryPrefs.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleDiet(tag)}
                          className={`h-8 px-2.5 rounded-md text-xs font-medium border ${
                            active
                              ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                              : 'bg-[#f7f4ee] text-[#5e554a] border-[#1f1b16]/10'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {copy.donorExtra.dietary[tag]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="pr-btn w-full h-12 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
                >
                  {submitting ? '…' : copy.modals.createAccountBtn}
                </button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleSignIn(e)} className="space-y-3.5">
                <div>
                  <label htmlFor="signin-id" className="block text-xs font-medium text-[#5e554a] mb-1">
                    {copy.modals.contactLabel}
                  </label>
                  <input
                    id="signin-id"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={translate("amara@example.com / 0771234567")}
                    className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="signin-pw" className="block text-xs font-medium text-[#5e554a] mb-1">
                    {copy.modals.passwordLabel}
                  </label>
                  <input
                    id="signin-pw"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="····"
                    className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="pr-btn w-full h-12 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
                >
                  {submitting ? '…' : copy.modals.signInBtn}
                </button>
              </form>
            )}
          </>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {errorMsg && (
              <div role="alert" className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 text-xs text-[#7f1d1d]">
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#5e554a] mb-1">{translate('Your name')}</label>
              <input
                id="prof-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-role" className="block text-xs font-medium text-[#5e554a] mb-1">{translate('Usual role')}</label>
                <select
                  id="prof-role"
                  value={preferredRole}
                  onChange={(e) => setPreferredRole(e.target.value as AccountRolePref)}
                  className="w-full h-11 px-2.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-xs"
                >
                  {ROLE_LABELS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {translate(r.label)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-vehicle" className="block text-xs font-medium text-[#5e554a] mb-1">{translate('Delivery vehicle')}</label>
                <select
                  id="prof-vehicle"
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value as VolunteerCandidate['vehicle'])}
                  className="w-full h-11 px-2.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-xs"
                >
                  <option value="Scooter">{translate('Scooter')}</option>
                  <option value="Bicycle">{translate('Bicycle')}</option>
                  <option value="Car">{translate('Car')}</option>
                  <option value="Walking">{translate('Walking')}</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="prof-kitchen" className="block text-xs font-medium text-[#5e554a] mb-1">
                {translate('Kitchen / place name (for sharing food)')}
              </label>
              <input
                id="prof-kitchen"
                type="text"
                value={kitchenName}
                onChange={(e) => setKitchenName(e.target.value)}
                placeholder={translate("e.g. Cinnamon Café")}
                className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#5e554a] mb-1.5">{translate('Food preferences')}</span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_DIETARY.map((tag) => {
                  const active = dietaryPrefs.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDiet(tag)}
                      className={`h-8 px-2.5 rounded-md text-xs font-medium border ${
                        active
                          ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                          : 'bg-[#f7f4ee] text-[#5e554a] border-[#1f1b16]/10'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {copy.donorExtra.dietary[tag]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="submit"
                className="pr-btn h-11 px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530] inline-flex items-center justify-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" weight="regular" aria-hidden="true" />
                <span>{copy.modals.save}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="pr-btn h-11 px-4 rounded-xl border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-xs font-medium hover:bg-[#efe9df] inline-flex items-center justify-center gap-1.5"
              >
                <SignOut className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
                <span>{copy.modals.signOutBtn}</span>
              </button>
            </div>
          </form>
        )}

        {/* Individual Guest & Account Switcher */}
        <div className="pt-4 border-t border-[#1f1b16]/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5e554a]">
              {copy.roles.guestSubtitle}
            </span>
            <button
              type="button"
              onClick={handleNewGuest}
              className="h-8 px-2.5 rounded-lg border border-[#15693b]/30 bg-[#15693b]/10 text-[#15693b] text-[11px] font-medium inline-flex items-center gap-1 hover:bg-[#15693b]/15"
            >
              <span>{copy.modals.newGuestBtn}</span>
            </button>
          </div>
          {otherProfiles.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {otherProfiles.map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => handleSwitchProfile(prof)}
                  className="h-8 px-2.5 rounded-lg border border-[#1f1b16]/10 bg-[#f7f4ee] hover:bg-[#efe9df] text-[11px] font-medium text-[#1f1b16] inline-flex items-center gap-1"
                >
                  <ArrowsLeftRight className="w-3 h-3 text-[#5c5347]" weight="regular" aria-hidden="true" />
                  <span className="inline-flex items-center gap-1">
                    {prof.displayName}
                    <span className="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-[#efe9df] text-[#5e554a]">
                      {prof.isGuest ? translate('Guest') : translate('Member')}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
          <p className="text-[11px] text-[#5e554a]">
            {translate('Every Guest ID & browser tab acts as an independent user sharing the live relay with its own points, badges & private pickup codes.')}
          </p>
        </div>

        <div className="pt-2 border-t border-[#1f1b16]/10">
          {!confirmCancelAll ? (
            <button
              type="button"
              disabled={activeDeliveryCount === 0}
              onClick={() => setConfirmCancelAll(true)}
              className="mx-auto block min-h-8 px-3 text-[11px] font-medium text-[#8b8175] hover:text-[#9b3f2d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {translate('Stop all deliveries')} · {activeDeliveryCount}
            </button>
          ) : (
            <div className="rounded-xl border border-[#c86b52]/30 bg-[#fff8f5] p-3 space-y-2">
              <p className="text-xs font-semibold text-[#813b2c]">{translate('Are you sure? This will stop all in-progress deliveries.')}</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setConfirmCancelAll(false)} className="min-h-9 rounded-lg border border-[#d8c9bd] bg-white px-2 text-xs font-semibold text-[#51483f]">
                  {translate('Keep deliveries')}
                </button>
                <button type="button" onClick={() => { onCancelAllDeliveries(); setConfirmCancelAll(false); onClose(); }} className="min-h-9 rounded-lg bg-[#a84432] px-2 text-xs font-bold text-white">
                  {translate('Confirm cancellation')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
