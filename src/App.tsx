import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  claimPixelInFirestore,
  loadLocalPixels,
  removeLocalPixels,
  saveLocalPixel,
  subscribePublicPixels,
  updatePixelInFirestore,
} from './services/pixelService';
import {
  computeCampaignStats,
  formatCurrency,
  makePixelKey,
  pickRandomOpenPixel,
  SEED_CLAIMED_PIXELS,
  SWEATER_EDITIONS,
  TIERS,
  WHOLESALE_BLANKET_COST_CENTS,
  type PixelSponsorship,
  type SponsorshipTier,
  type SweaterEdition,
} from './utils/sweater';
import { SweaterGrid } from './components/SweaterGrid';
import { SponsorshipModal } from './components/SponsorshipModal';
import { DonorWall } from './components/DonorWall';

const BLANKETS_IMAGE_URL = '/src/assets/images/winter_blankets_stack_1797409728587.jpg';
const KNIT_IMAGE_URL = '/src/assets/images/holiday_knit_texture_1797409729065.jpg';

function PixelBrandMark() {
  return (
    <div className="inline-flex items-center gap-2.5 justify-center" aria-hidden="true">
      {/* Pixel heart */}
      <svg width="28" height="24" viewBox="0 0 7 6" className="shrink-0">
        <rect x="1" y="0" width="2" height="1" fill="#ef6351" />
        <rect x="4" y="0" width="2" height="1" fill="#ef6351" />
        <rect x="0" y="1" width="3" height="1" fill="#ef6351" />
        <rect x="4" y="1" width="3" height="1" fill="#ef6351" />
        <rect x="0" y="2" width="7" height="1" fill="#e14d3f" />
        <rect x="1" y="3" width="5" height="1" fill="#e14d3f" />
        <rect x="2" y="4" width="3" height="1" fill="#dc2626" />
        <rect x="3" y="5" width="1" height="1" fill="#dc2626" />
      </svg>
      {/* Cross-stitch snowflake */}
      <svg width="24" height="24" viewBox="0 0 5 5" className="shrink-0">
        <rect x="0" y="0" width="1" height="1" fill="#ef6351" />
        <rect x="4" y="0" width="1" height="1" fill="#ef6351" />
        <rect x="1" y="1" width="1" height="1" fill="#fca5a5" />
        <rect x="3" y="1" width="1" height="1" fill="#fca5a5" />
        <rect x="2" y="2" width="1" height="1" fill="#ef6351" />
        <rect x="1" y="3" width="1" height="1" fill="#fca5a5" />
        <rect x="3" y="3" width="1" height="1" fill="#fca5a5" />
        <rect x="0" y="4" width="1" height="1" fill="#ef6351" />
        <rect x="4" y="4" width="1" height="1" fill="#ef6351" />
      </svg>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudPixels, setCloudPixels] = useState<Record<string, PixelSponsorship>>({});
  const [localPixels, setLocalPixels] = useState<Record<string, PixelSponsorship>>(() =>
    loadLocalPixels()
  );

  const [activeSweater, setActiveSweater] = useState<SweaterEdition>('santa');
  const [selectedTier, setSelectedTier] = useState<SponsorshipTier>('standard');
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'claim' | 'inspect';
    sweaterId: SweaterEdition;
    pixelIndex: number | null;
  }>({ isOpen: false, mode: 'claim', sweaterId: 'santa', pixelIndex: null });
  const [highlightedPixel, setHighlightedPixel] = useState<{
    sweaterId: SweaterEdition;
    pixelIndex: number;
  } | null>(null);
  const [syncingLocal, setSyncingLocal] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [blanketImgError, setBlanketImgError] = useState(false);
  const [knitImgError, setKnitImgError] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribeAuth;
  }, []);

  useEffect(() => {
    const unsubscribePixels = subscribePublicPixels(
      (nextCloud) => {
        setCloudPixels(nextCloud);
      },
      () => {
        // Keep seed + local pixels visible if cloud subscription encounters an issue
      }
    );
    return unsubscribePixels;
  }, []);

  const claimedMap = useMemo<Record<string, PixelSponsorship>>(() => {
    const merged: Record<string, PixelSponsorship> = {};
    for (const seed of SEED_CLAIMED_PIXELS) {
      merged[makePixelKey(seed.sweaterId, seed.pixelIndex)] = seed;
    }
    for (const [key, localItem] of Object.entries(localPixels)) {
      if (!merged[key]) merged[key] = localItem;
    }
    for (const [key, cloudItem] of Object.entries(cloudPixels)) {
      merged[key] = cloudItem;
    }
    return merged;
  }, [cloudPixels, localPixels]);

  const stats = useMemo(
    () => computeCampaignStats(claimedMap, activeSweater),
    [claimedMap, activeSweater]
  );

  const unsyncedLocalCount = useMemo(
    () => Object.keys(localPixels).filter((key) => !cloudPixels[key]).length,
    [localPixels, cloudPixels]
  );

  const handleOpenRandomPixel = () => {
    const nextIdx = pickRandomOpenPixel(activeSweater, claimedMap);
    if (nextIdx === null) return;
    setModalState({
      isOpen: true,
      mode: 'claim',
      sweaterId: activeSweater,
      pixelIndex: nextIdx,
    });
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled.');
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOutUser();
  };

  const handleSubmitClaim = async (payload: {
    sweaterId: SweaterEdition;
    pixelIndex: number;
    sponsorName: string;
    message: string;
    link: string;
    tier: SponsorshipTier;
    amountCents: number;
  }): Promise<PixelSponsorship> => {
    const created: PixelSponsorship = {
      sweaterId: payload.sweaterId,
      pixelIndex: payload.pixelIndex,
      sponsorName: payload.sponsorName,
      message: payload.message,
      link: payload.link,
      tier: payload.tier,
      amountCents: payload.amountCents,
      source: user ? 'cloud' : 'local',
      ownerUid: user?.uid,
      createdAtMs: Date.now(),
    };

    if (user && user.emailVerified) {
      await claimPixelInFirestore(payload, user);
    } else {
      const nextLocal = saveLocalPixel(created);
      setLocalPixels(nextLocal);
    }

    setHighlightedPixel({ sweaterId: payload.sweaterId, pixelIndex: payload.pixelIndex });
    return created;
  };

  const handleUpdateExisting = async (payload: {
    sweaterId: SweaterEdition;
    pixelIndex: number;
    sponsorName: string;
    message: string;
    link: string;
    tier: SponsorshipTier;
  }): Promise<void> => {
    const existing = claimedMap[makePixelKey(payload.sweaterId, payload.pixelIndex)];
    if (!existing) return;

    if (existing.source === 'cloud' && user && existing.ownerUid === user.uid) {
      await updatePixelInFirestore(payload);
    } else if (existing.source === 'local') {
      const updated: PixelSponsorship = {
        ...existing,
        sponsorName: payload.sponsorName,
        message: payload.message,
        link: payload.link,
      };
      setLocalPixels(saveLocalPixel(updated));
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!user || !user.emailVerified || unsyncedLocalCount === 0) return;
    setSyncingLocal(true);
    try {
      const syncedKeys: string[] = [];
      for (const [key, localItem] of Object.entries(localPixels)) {
        if (cloudPixels[key]) {
          syncedKeys.push(key);
          continue;
        }
        await claimPixelInFirestore(
          {
            sweaterId: localItem.sweaterId,
            pixelIndex: localItem.pixelIndex,
            sponsorName: localItem.sponsorName,
            message: localItem.message,
            link: localItem.link,
            tier: localItem.tier,
          },
          user
        );
        syncedKeys.push(key);
      }
      setLocalPixels(removeLocalPixels(syncedKeys));
    } finally {
      setSyncingLocal(false);
    }
  };

  const activeExistingPixel =
    modalState.pixelIndex !== null
      ? claimedMap[makePixelKey(modalState.sweaterId, modalState.pixelIndex)] ?? null
      : null;

  const isOwnerOfExisting = Boolean(
    activeExistingPixel &&
      (activeExistingPixel.source === 'local' ||
        (activeExistingPixel.source === 'cloud' &&
          user &&
          activeExistingPixel.ownerUid === user.uid))
  );

  return (
    <div className="min-h-screen bg-[#0e131b] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="border-b border-slate-800/80 bg-[#0e131b]/95 sticky top-0 z-40 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-[#ef6351] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Pixel for Warmth
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a
              href="#sweater-board"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              The Sweater
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#donor-wall"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Donor Wall
            </a>
            <a
              href="#impact"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Impact
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenRandomPixel}
              disabled={stats.activeOpenPixelsCount === 0}
              className="px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {stats.activeOpenPixelsCount === 0 ? 'Sweater Full' : 'Buy Pixel Block'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 space-y-5">
        {/* Centered Reference Hero + Glowing Golden Progress Card */}
        <section className="space-y-3.5">
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <PixelBrandMark />
            <h1 className="text-2xl sm:text-3xl font-bold text-[#ef6351] tracking-tight leading-[1.1]">
              PIXEL FOR WARMTH
            </h1>
            <p className="text-sm text-slate-300">
              Buy a Pixel, Gift a Blanket
            </p>
          </div>

          <div className="max-w-4xl mx-auto bg-[#141b25] border border-slate-700/80 rounded-xl px-4 py-3 sm:px-5 sm:py-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm sm:text-base font-semibold text-white">
                50% of All Proceeds Buy Winter Blankets & Warm Meals
              </p>
              <span
                className="text-xs sm:text-sm font-mono tabular-nums text-amber-300 font-semibold"
                data-testid="blanket-count-text"
              >
                {stats.blanketsFunded} {stats.blanketsFunded === 1 ? 'blanket' : 'blankets'} funded
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Holiday sweater sponsorship progress"
              aria-valuemin={0}
              aria-valuemax={stats.activeTotalPixels}
              aria-valuenow={stats.activeClaimedCount}
              className="w-full h-3.5 bg-[#0b1017] border border-slate-800 rounded-full overflow-hidden p-0.5"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-200 shadow-[0_0_12px_rgba(245,158,11,0.4)] transition-[width] duration-300 ease-out"
                style={{ width: `${Math.max(stats.activePercentComplete, 4)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span className="font-mono tabular-nums" data-testid="pixel-count-text">
                {stats.activeClaimedCount} / {stats.activeTotalPixels} pixels on{' '}
                {SWEATER_EDITIONS[activeSweater].shortName} ({stats.activePercentComplete}%)
              </span>
              <span className="font-mono tabular-nums text-emerald-400" data-testid="total-raised-text">
                {formatCurrency(stats.totalRaisedCents)} raised ({formatCurrency(stats.blanketFundCents)}{' '}
                blanket fund · {formatCurrency(stats.remainderTowardNextBlanketCents)}/{formatCurrency(WHOLESALE_BLANKET_COST_CENTS)} next)
              </span>
            </div>
          </div>
        </section>

        {/* Primary 2-Column Workspace: Interactive Santa / Classic Sweater Grid + Sponsor Card */}
        <section
          id="sweater-board"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          <div className="lg:col-span-8">
            <SweaterGrid
              activeSweater={activeSweater}
              onChangeSweater={(ed) => {
                setActiveSweater(ed);
                setHighlightedPixel(null);
              }}
              claimedMap={claimedMap}
              selectedPixelIndex={
                modalState.sweaterId === activeSweater ? modalState.pixelIndex : null
              }
              highlightedPixelIndex={
                highlightedPixel?.sweaterId === activeSweater
                  ? highlightedPixel.pixelIndex
                  : null
              }
              onSelectOpenPixel={(idx) =>
                setModalState({
                  isOpen: true,
                  mode: 'claim',
                  sweaterId: activeSweater,
                  pixelIndex: idx,
                })
              }
              onSelectClaimedPixel={(pixel) => {
                setHighlightedPixel({
                  sweaterId: pixel.sweaterId,
                  pixelIndex: pixel.pixelIndex,
                });
                setModalState({
                  isOpen: true,
                  mode: 'inspect',
                  sweaterId: pixel.sweaterId,
                  pixelIndex: pixel.pixelIndex,
                });
              }}
            />
          </div>

          <aside
            id="how-it-works"
            className="lg:col-span-4 bg-[#141b25] border border-slate-700/80 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3.5">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-white">
                  Sponsor a Pixel Block
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Pick any stitch on the {SWEATER_EDITIONS[activeSweater].shortName}, attach your wish, and help fund thermal winter blankets.
                </p>
              </div>

              <div className="space-y-2.5" role="group" aria-label="Sponsorship tier selection">
                {(['standard', 'vip'] as const).map((tierKey) => {
                  const tier = TIERS[tierKey];
                  const active = selectedTier === tierKey;
                  return (
                    <button
                      key={tierKey}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedTier(tierKey)}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? tierKey === 'vip'
                            ? 'bg-[#0e131b] border-amber-400'
                            : 'bg-[#0e131b] border-emerald-400'
                          : 'bg-[#0e131b]/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-white">
                          {tier.name}
                        </span>
                        <span
                          className={`text-sm font-semibold font-mono tabular-nums ${
                            tierKey === 'vip' ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {tier.priceLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {tier.summary}
                      </p>
                    </button>
                  );
                })}
              </div>

              <ol className="space-y-1.5 text-xs text-slate-300 leading-relaxed list-decimal list-inside pt-2 border-t border-slate-800/80">
                <li>Click any sweater stitch or press Buy Pixel Block below.</li>
                <li>Add your name, wish, and optional VIP link.</li>
                <li>Confirm to light up your stitch permanently.</li>
              </ol>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-800/80">
              <button
                type="button"
                onClick={handleOpenRandomPixel}
                disabled={stats.activeOpenPixelsCount === 0}
                className="w-full py-3 px-4 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:opacity-50 text-slate-950 text-sm font-bold shadow-[0_2px_12px_rgba(245,158,11,0.25)] transition-colors cursor-pointer"
              >
                Buy Pixel Block
              </button>

              {authReady && (
                <div className="pt-1 text-xs space-y-2">
                  {user ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-300 truncate">
                        Signed in: <strong className="text-white font-medium">{user.email}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="text-slate-400 hover:text-white underline underline-offset-4 shrink-0 cursor-pointer"
                      >
                        Sign out
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Sync across devices</span>
                      <button
                        type="button"
                        onClick={() => void handleSignIn()}
                        className="text-amber-300 hover:text-amber-200 font-medium whitespace-nowrap cursor-pointer"
                      >
                        Sign in with Google
                      </button>
                    </div>
                  )}

                  {user && unsyncedLocalCount > 0 && (
                    <button
                      type="button"
                      disabled={syncingLocal}
                      onClick={() => void handleSyncLocalToCloud()}
                      className="w-full py-1.5 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-amber-300 font-medium transition-colors cursor-pointer"
                    >
                      {syncingLocal
                        ? 'Publishing...'
                        : `Publish ${unsyncedLocalCount} local ${
                            unsyncedLocalCount === 1 ? 'pixel' : 'pixels'
                          } to cloud`}
                    </button>
                  )}

                  {authError && (
                    <p className="text-red-400" role="alert">
                      {authError}
                    </p>
                  )}
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* Donor Wall */}
        <DonorWall
          claimedMap={claimedMap}
          onFocusPixel={(ed, idx) => {
            setActiveSweater(ed);
            setHighlightedPixel({ sweaterId: ed, pixelIndex: idx });
            document.getElementById('sweater-board')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* Impact & Craft Editorial Section */}
        <section id="impact" className="pt-14 border-t border-slate-800/80 space-y-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Where Every Pixel Goes
            </h2>
            <p className="text-sm sm:text-base text-slate-300 mt-2 leading-relaxed">
              Half of every pixel contribution purchases heavyweight wholesale wool blankets at $8.00 per blanket, distributed to local winter shelters and outreach teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <article className="bg-[#141b25] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#162033] overflow-hidden">
                {blanketImgError ? (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center bg-gradient-to-br from-red-950/60 to-slate-900">
                    <span className="text-sm font-medium text-slate-300">
                      Winter Thermal Wool Blankets
                    </span>
                  </div>
                ) : (
                  <img
                    src={BLANKETS_IMAGE_URL}
                    alt="Folded crimson, pine green, and oatmeal winter wool blankets ready for distribution"
                    referrerPolicy="no-referrer"
                    onError={() => setBlanketImgError(true)}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-6 space-y-2 flex-1">
                <p className="text-xs font-mono tabular-nums text-amber-400">
                  50% Direct Allocation · $8.00 / Blanket
                </p>
                <h3 className="text-lg font-semibold text-white">
                  Warm Wool Blankets Delivered Directly
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Four Standard pixels ($8.00 raised) or one VIP Gold pixel ($9.00 raised) immediately puts at least half a blanket into distribution—and every $16.00 raised funds a complete thermal blanket.
                </p>
              </div>
            </article>

            <article className="bg-[#141b25] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#162033] overflow-hidden">
                {knitImgError ? (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center bg-gradient-to-br from-emerald-950/60 to-slate-900">
                    <span className="text-sm font-medium text-slate-300">
                      Hand-Knitted Holiday Sweater Craft
                    </span>
                  </div>
                ) : (
                  <img
                    src={KNIT_IMAGE_URL}
                    alt="Close-up of a knitted cranberry red, forest green, and gold Nordic holiday sweater"
                    referrerPolicy="no-referrer"
                    onError={() => setKnitImgError(true)}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-6 space-y-2 flex-1">
                <p className="text-xs font-mono tabular-nums text-emerald-400">
                  {stats.totalCombinedPixels} Total Stitches · 2 Sweater Editions
                </p>
                <h3 className="text-lg font-semibold text-white">
                  A Living Keepsake of Community Generosity
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Sponsor a stitch on either the Holiday Santa Claus Sweater or the Classic Holiday Sweater—turning collective micro-donations into visible warmth.
                </p>
              </div>
            </article>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>Pixel for Warmth · Community Holiday Blanket Drive</span>
          <a href="#sweater-board" className="hover:text-slate-200 transition-colors">
            Back to sweater grid
          </a>
        </div>
      </footer>

      <SponsorshipModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        sweaterId={modalState.sweaterId}
        pixelIndex={modalState.pixelIndex}
        existingPixel={activeExistingPixel}
        selectedTier={selectedTier}
        claimedMap={claimedMap}
        isSignedIn={Boolean(user)}
        userEmail={user?.email ?? null}
        isOwnerOfExisting={isOwnerOfExisting}
        onSelectTier={setSelectedTier}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSignIn={handleSignIn}
        onSubmitClaim={handleSubmitClaim}
        onUpdateExisting={handleUpdateExisting}
      />
    </div>
  );
}
