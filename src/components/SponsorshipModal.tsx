import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import {
  formatCurrency,
  getPixelCoords,
  MAX_LINK_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_SPONSOR_NAME_LENGTH,
  SWEATER_EDITIONS,
  TIERS,
  validateSponsorshipInput,
  type PixelSponsorship,
  type SponsorshipTier,
  type SweaterEdition,
  type ValidationErrors,
} from '../utils/sweater';

interface SponsorshipModalProps {
  isOpen: boolean;
  mode: 'claim' | 'inspect';
  sweaterId: SweaterEdition;
  pixelIndex: number | null;
  existingPixel: PixelSponsorship | null;
  selectedTier: SponsorshipTier;
  claimedMap: Record<string, PixelSponsorship>;
  isSignedIn: boolean;
  userEmail: string | null;
  isOwnerOfExisting: boolean;
  onSelectTier: (tier: SponsorshipTier) => void;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSubmitClaim: (payload: {
    sweaterId: SweaterEdition;
    pixelIndex: number;
    sponsorName: string;
    message: string;
    link: string;
    tier: SponsorshipTier;
    amountCents: number;
  }) => Promise<PixelSponsorship>;
  onUpdateExisting: (payload: {
    sweaterId: SweaterEdition;
    pixelIndex: number;
    sponsorName: string;
    message: string;
    link: string;
    tier: SponsorshipTier;
  }) => Promise<void>;
}

export function SponsorshipModal({
  isOpen,
  mode,
  sweaterId,
  pixelIndex,
  existingPixel,
  selectedTier,
  claimedMap,
  isSignedIn,
  userEmail,
  isOwnerOfExisting,
  onSelectTier,
  onClose,
  onSignIn,
  onSubmitClaim,
  onUpdateExisting,
}: SponsorshipModalProps) {
  const [sponsorName, setSponsorName] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [receipt, setReceipt] = useState<PixelSponsorship | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setReceipt(null);
    setIsSubmitting(false);
    setIsEditingExisting(false);

    if (mode === 'inspect' && existingPixel) {
      setSponsorName(existingPixel.sponsorName);
      setMessage(existingPixel.message);
      setLink(existingPixel.link);
    } else {
      setSponsorName('');
      setMessage('');
      setLink('');
      setTimeout(() => nameInputRef.current?.focus(), 20);
    }
  }, [isOpen, mode, sweaterId, pixelIndex, existingPixel]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || pixelIndex === null) return null;

  const coords = getPixelCoords(pixelIndex, sweaterId);
  const activeTierConfig = TIERS[selectedTier];
  const editionName = SWEATER_EDITIONS[sweaterId].name;

  const handleClaimSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validation = validateSponsorshipInput({
      sweaterId,
      pixelIndex,
      sponsorName,
      message,
      link,
      tier: selectedTier,
      claimedMap,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const saved = await onSubmitClaim(validation.normalized);
      setReceipt(saved);
    } catch (err) {
      setErrors({
        general:
          err instanceof Error
            ? err.message
            : 'Unable to complete sponsorship right now. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!existingPixel) return;
    const trimmedName = sponsorName.trim();
    const trimmedMsg = message.trim();
    const trimmedLink = existingPixel.tier === 'vip' ? link.trim() : '';

    const nextErrors: ValidationErrors = {};
    if (!trimmedName) nextErrors.sponsorName = 'Enter your name or @handle.';
    if (!trimmedMsg) nextErrors.message = 'Enter a holiday wish.';
    if (trimmedLink && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(trimmedLink)) {
      nextErrors.link = 'Enter a valid URL starting with https:// or http://';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      await onUpdateExisting({
        sweaterId: existingPixel.sweaterId,
        pixelIndex: existingPixel.pixelIndex,
        sponsorName: trimmedName,
        message: trimmedMsg,
        link: trimmedLink,
        tier: existingPixel.tier,
      });
      setIsEditingExisting(false);
    } catch (err) {
      setErrors({
        general: err instanceof Error ? err.message : 'Could not update your pixel wish.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sponsorship-modal-title"
        className="w-full max-w-md bg-[#141b25] border border-slate-700 rounded-xl p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-mono tabular-nums text-amber-400">
              {editionName} · Stitch {coords.label}
            </p>
            <h2 id="sponsorship-modal-title" className="text-xl font-semibold text-white mt-0.5">
              {receipt
                ? 'Sponsorship Confirmed'
                : mode === 'inspect' && existingPixel
                  ? isEditingExisting
                    ? 'Edit Your Pixel Wish'
                    : 'Sponsored Stitch'
                  : `Claim Pixel ${coords.label}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {receipt ? (
          <div className="space-y-4" data-testid="sponsorship-receipt">
            <div className="rounded-lg bg-[#0e131b] border border-emerald-500/40 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Your pixel is now stitched onto the sweater</span>
              </div>
              <div className="text-xs text-slate-400 flex flex-wrap gap-x-2 gap-y-1">
                <span className="font-mono tabular-nums text-slate-200">{coords.label}</span>
                <span aria-hidden="true">·</span>
                <span>{receipt.tier === 'vip' ? 'VIP Gold Pixel' : 'Standard Pixel'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-white">
                  {formatCurrency(receipt.amountCents)}
                </span>
              </div>
              <p className="text-sm font-semibold text-white">{receipt.sponsorName}</p>
              <p className="text-sm text-slate-300">{receipt.message}</p>
              <p className="text-xs text-slate-400 pt-1 border-t border-slate-800">
                50% ({formatCurrency(Math.floor(receipt.amountCents * 0.5))}) added directly to the winter blanket fund.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 text-sm font-bold transition-colors cursor-pointer"
            >
              Return to Sweater
            </button>
          </div>
        ) : mode === 'inspect' && existingPixel && !isEditingExisting ? (
          <div className="space-y-4">
            <div className="rounded-lg bg-[#0e131b] border border-slate-800 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span
                  className={
                    existingPixel.tier === 'vip'
                      ? 'text-amber-400 font-semibold'
                      : 'text-emerald-400 font-semibold'
                  }
                >
                  {existingPixel.tier === 'vip' ? 'VIP Gold Pixel' : 'Standard Pixel'}
                </span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(existingPixel.amountCents)}
                </span>
              </div>
              <p className="text-base font-semibold text-white">{existingPixel.sponsorName}</p>
              <p className="text-sm text-slate-200 leading-relaxed">{existingPixel.message}</p>
              {existingPixel.tier === 'vip' && existingPixel.link && (
                <a
                  href={existingPixel.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 underline underline-offset-4 pt-1"
                >
                  {existingPixel.link}
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="flex items-center gap-3">
              {isOwnerOfExisting && (
                <button
                  type="button"
                  onClick={() => setIsEditingExisting(true)}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Edit Wish
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 text-sm font-bold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={isEditingExisting ? handleEditSubmit : handleClaimSubmit}
            noValidate
            className="space-y-4"
          >
            {!isEditingExisting && (
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#0e131b] border border-slate-800 rounded-lg">
                {(['standard', 'vip'] as const).map((tierKey) => {
                  const cfg = TIERS[tierKey];
                  const active = selectedTier === tierKey;
                  return (
                    <button
                      key={tierKey}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectTier(tierKey)}
                      className={`px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? tierKey === 'vip'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/60'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/60'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {cfg.name} · {cfg.priceLabel}
                    </button>
                  );
                })}
              </div>
            )}

            {errors.general && (
              <p role="alert" className="text-xs text-red-400 bg-red-950/50 border border-red-900 rounded-lg px-3 py-2">
                {errors.general}
              </p>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="sponsorName" className="text-xs font-medium text-slate-300">
                  Your Name or @Handle
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {sponsorName.length}/{MAX_SPONSOR_NAME_LENGTH}
                </span>
              </div>
              <input
                ref={nameInputRef}
                id="sponsorName"
                type="text"
                maxLength={MAX_SPONSOR_NAME_LENGTH}
                value={sponsorName}
                onChange={(e) => setSponsorName(e.target.value)}
                placeholder="e.g. @alex_travels"
                aria-invalid={Boolean(errors.sponsorName)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0e131b] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              {errors.sponsorName && (
                <p role="alert" className="text-xs text-red-400 mt-1">
                  {errors.sponsorName}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="sponsorMsg" className="text-xs font-medium text-slate-300">
                  Holiday Message
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
              <textarea
                id="sponsorMsg"
                rows={2}
                maxLength={MAX_MESSAGE_LENGTH}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Sending warmth from New York!"
                aria-invalid={Boolean(errors.message)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0e131b] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 resize-none"
              />
              {errors.message && (
                <p role="alert" className="text-xs text-red-400 mt-1">
                  {errors.message}
                </p>
              )}
            </div>

            {(isEditingExisting ? existingPixel?.tier === 'vip' : selectedTier === 'vip') && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="sponsorLink" className="text-xs font-medium text-slate-300">
                    Website or Social Link (VIP)
                  </label>
                  <span className="text-[11px] text-amber-400">Clickable on sweater</span>
                </div>
                <input
                  id="sponsorLink"
                  type="url"
                  maxLength={MAX_LINK_LENGTH}
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://yourwebsite.com"
                  aria-invalid={Boolean(errors.link)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0e131b] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                {errors.link && (
                  <p role="alert" className="text-xs text-red-400 mt-1">
                    {errors.link}
                  </p>
                )}
              </div>
            )}

            {!isEditingExisting && (
              <div className="rounded-lg bg-[#0e131b] border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                {isSignedIn ? (
                  <span className="text-slate-300 truncate">
                    Publishing globally as <span className="text-white font-medium">{userEmail}</span>
                  </span>
                ) : (
                  <>
                    <span className="text-slate-400">
                      Saving locally unless signed in
                    </span>
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="text-amber-300 hover:text-amber-200 font-medium whitespace-nowrap cursor-pointer"
                    >
                      Sign in with Google
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={isEditingExisting ? () => setIsEditingExisting(false) : onClose}
                className="flex-1 py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-[2] py-2.5 px-4 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-60 text-slate-950 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {isSubmitting
                  ? 'Saving...'
                  : isEditingExisting
                    ? 'Save Changes'
                    : `Proceed to Pay (${activeTierConfig.priceLabel})`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
