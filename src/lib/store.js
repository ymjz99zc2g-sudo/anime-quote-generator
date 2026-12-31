import { sha256, uid, AVATAR_COLORS } from './utils.js';

const USERS_KEY = 'lockin_users';
const SESSION_KEY = 'lockin_session';
const dataKey = (userId) => `lockin_data_${userId}`;

export function defaultData() {
  return {
    materials: {},
    xp: 0,
    activityDates: [],
    quests: null,
    achievements: [],
    rivals: null,
    settings: { dailyGoal: 30, explanationLevel: 'simple' },
    quizLog: [],
    studyLog: [],
    createdAt: Date.now(),
  };
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

export const store = {
  getUsers: () => readJSON(USERS_KEY, []),
  saveUsers: (users) => writeJSON(USERS_KEY, users),

  getUser: (id) => store.getUsers().find((u) => u.id === id) || null,

  findUserByEmail: (email) =>
    store.getUsers().find((u) => u.email.toLowerCase() === String(email).toLowerCase()) || null,

  async createUser({ name, email, password }) {
    const users = store.getUsers();
    if (store.findUserByEmail(email)) throw new Error('An account with this email already exists.');
    const user = {
      id: uid('usr'),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passHash: await sha256(password),
      avatarColor: AVATAR_COLORS[users.length % AVATAR_COLORS.length],
      createdAt: Date.now(),
    };
    users.push(user);
    store.saveUsers(users);
    store.setData(user.id, defaultData());
    return user;
  },

  updateUser(id, patch) {
    const users = store.getUsers().map((u) => (u.id === id ? { ...u, ...patch } : u));
    store.saveUsers(users);
    return users.find((u) => u.id === id) || null;
  },

  deleteUser(id) {
    store.saveUsers(store.getUsers().filter((u) => u.id !== id));
    localStorage.removeItem(dataKey(id));
    if (store.getSession() === id) store.clearSession();
  },

  getSession: () => readJSON(SESSION_KEY, null),
  setSession: (id) => writeJSON(SESSION_KEY, id),
  clearSession: () => localStorage.removeItem(SESSION_KEY),

  getData: (userId) => ({ ...defaultData(), ...readJSON(dataKey(userId), null) }),
  setData: (userId, data) => writeJSON(dataKey(userId), data),
};
