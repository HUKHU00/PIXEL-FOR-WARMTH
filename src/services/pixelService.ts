import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  isSweaterPixel,
  makeFirestoreDocId,
  makePixelKey,
  MAX_LINK_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_SPONSOR_NAME_LENGTH,
  parseFirestoreDocId,
  type PixelSponsorship,
  type SponsorshipTier,
  type SweaterEdition,
} from '../utils/sweater';

const LOCAL_STORAGE_KEY = 'pixel_for_warmth_local_v2';

export function loadLocalPixels(): Record<string, PixelSponsorship> {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PixelSponsorship>;
    const result: Record<string, PixelSponsorship> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!value || typeof value.pixelIndex !== 'number') continue;
      const sweaterId: SweaterEdition = value.sweaterId === 'santa' ? 'santa' : 'classic';
      if (
        isSweaterPixel(value.pixelIndex, sweaterId) &&
        typeof value.sponsorName === 'string' &&
        typeof value.message === 'string'
      ) {
        result[key] = {
          ...value,
          sweaterId,
          source: 'local',
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveLocalPixel(pixel: PixelSponsorship): Record<string, PixelSponsorship> {
  const existing = loadLocalPixels();
  const key = makePixelKey(pixel.sweaterId, pixel.pixelIndex);
  const next = {
    ...existing,
    [key]: {
      ...pixel,
      source: 'local' as const,
    },
  };
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return next;
}

export function removeLocalPixels(keys: string[]): Record<string, PixelSponsorship> {
  const existing = loadLocalPixels();
  const next = { ...existing };
  for (const key of keys) {
    delete next[key];
  }
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

function parseTimestampMs(raw: unknown): number {
  if (raw instanceof Timestamp) return raw.toMillis();
  if (
    raw &&
    typeof raw === 'object' &&
    'toMillis' in raw &&
    typeof (raw as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export function subscribePublicPixels(
  onUpdate: (cloudPixels: Record<string, PixelSponsorship>) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'pixels';
  const q = query(collection(db, path), where('isPublic', '==', true), limit(500));

  return onSnapshot(
    q,
    (snapshot) => {
      const next: Record<string, PixelSponsorship> = {};
      snapshot.forEach((docSnap) => {
        const parsed = parseFirestoreDocId(docSnap.id);
        const data = docSnap.data();
        if (!parsed || typeof data.pixelIndex !== 'number') return;
        const tier: SponsorshipTier = data.tier === 'vip' ? 'vip' : 'standard';
        const key = makePixelKey(parsed.sweaterId, data.pixelIndex);
        next[key] = {
          sweaterId: parsed.sweaterId,
          pixelIndex: data.pixelIndex,
          sponsorName: String(data.sponsorName ?? ''),
          message: String(data.message ?? ''),
          link: String(data.link ?? ''),
          tier,
          amountCents: tier === 'vip' ? 900 : 200,
          source: 'cloud',
          ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
          createdAtMs: parseTimestampMs(data.createdAt),
        };
      });
      onUpdate(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped);
      }
    }
  );
}

export async function claimPixelInFirestore(
  payload: {
    sweaterId: SweaterEdition;
    pixelIndex: number;
    sponsorName: string;
    message: string;
    link: string;
    tier: SponsorshipTier;
  },
  user: User
): Promise<void> {
  const docId = makeFirestoreDocId(payload.sweaterId, payload.pixelIndex);
  const path = `pixels/${docId}`;
  const safeName = payload.sponsorName.trim().slice(0, MAX_SPONSOR_NAME_LENGTH);
  const safeMessage = payload.message.trim().slice(0, MAX_MESSAGE_LENGTH);
  const safeLink =
    payload.tier === 'vip' ? payload.link.trim().slice(0, MAX_LINK_LENGTH) : '';

  try {
    await setDoc(doc(db, 'pixels', docId), {
      pixelIndex: payload.pixelIndex,
      sponsorName: safeName,
      message: safeMessage,
      link: safeLink,
      tier: payload.tier,
      amountCents: payload.tier === 'vip' ? 900 : 200,
      ownerUid: user.uid,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePixelInFirestore(payload: {
  sweaterId: SweaterEdition;
  pixelIndex: number;
  sponsorName: string;
  message: string;
  link: string;
  tier: SponsorshipTier;
}): Promise<void> {
  const docId = makeFirestoreDocId(payload.sweaterId, payload.pixelIndex);
  const path = `pixels/${docId}`;
  const safeName = payload.sponsorName.trim().slice(0, MAX_SPONSOR_NAME_LENGTH);
  const safeMessage = payload.message.trim().slice(0, MAX_MESSAGE_LENGTH);
  const safeLink =
    payload.tier === 'vip' ? payload.link.trim().slice(0, MAX_LINK_LENGTH) : '';

  try {
    await updateDoc(doc(db, 'pixels', docId), {
      sponsorName: safeName,
      message: safeMessage,
      link: safeLink,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
