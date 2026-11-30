import {
  getSessionUid,
  multiplayerStore,
  setSessionUid,
} from '../lib/multiplayerStore';
import { UserProfile } from '../types';

const AVATAR_COLORS = [
  'bg-emerald-600',
  'bg-teal-600',
  'bg-cyan-600',
  'bg-indigo-600',
  'bg-violet-600',
  'bg-amber-600',
];

const STARTER_BOTS: UserProfile[] = [
  {
    uid: 'bot-hoops-guru',
    username: 'sam_salamander',
    daresKept: 12,
    avatarColor: 'bg-emerald-600',
    createdAt: 1700000000000,
  },
  {
    uid: 'bot-gridiron-ace',
    username: 'ariana_armadillo',
    daresKept: 9,
    avatarColor: 'bg-cyan-600',
    createdAt: 1700000000001,
  },
];

export const authService = {
  async joinOrSwitchPlayer(username: string): Promise<UserProfile> {
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanUsername.length < 2) {
      throw new Error('Pick a player handle with at least 2 letters or numbers.');
    }

    const allUsers = await multiplayerStore.fetchAllUsers();
    const existing = allUsers.find((u) => u.username === cleanUsername);

    if (existing) {
      setSessionUid(existing.uid);
      return existing;
    }

    const newProfile: UserProfile = {
      uid: `player-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      username: cleanUsername,
      daresKept: 0,
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      createdAt: Date.now(),
    };

    const saved = await multiplayerStore.upsertUser(newProfile);

    // Seed both starter bots and link them as accepted friends for the new player
    const now = Date.now();
    for (const bot of STARTER_BOTS) {
      await multiplayerStore.upsertUser(bot);
      await multiplayerStore.createFriendship({
        id: `friend-${saved.uid}-${bot.uid}`,
        requesterId: bot.uid,
        requesterUsername: bot.username,
        recipientId: saved.uid,
        recipientUsername: saved.username,
        status: 'accepted',
        createdAt: now,
      });
    }

    setSessionUid(saved.uid);
    return saved;
  },

  async restoreSession(): Promise<UserProfile | null> {
    const uid = getSessionUid();
    if (!uid) return null;
    const allUsers = await multiplayerStore.fetchAllUsers();
    return allUsers.find((u) => u.uid === uid) || null;
  },

  async listExistingPlayers(): Promise<UserProfile[]> {
    return multiplayerStore.fetchAllUsers();
  },

  leaveSession(): void {
    setSessionUid(null);
  },
};