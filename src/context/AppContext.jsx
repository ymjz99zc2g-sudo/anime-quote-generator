import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { store } from '../lib/store.js';
import { idbDel, idbDelPrefix } from '../lib/db.js';
import { sha256, todayStr } from '../lib/utils.js';
import {
  ensureQuests,
  applyQuestProgress,
  checkAchievements,
  bumpStat,
  ensureRivals,
  driftRivals,
} from '../lib/gamification.js';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

let toastSeq = 0;

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    const id = store.getSession();
    return id ? store.getUser(id) : null;
  });
  const [data, setDataState] = useState(() => (user ? store.getData(user.id) : null));
  const dataRef = useRef(data);
  const [toasts, setToasts] = useState([]);
  const [tabPaths, setTabPaths] = useState({
    home: '/',
    materials: '/materials',
    quiz: '/quiz',
    plan: '/plan',
    profile: '/profile',
  });

  const toast = useCallback((message, type = 'info') => {
    const id = ++toastSeq;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const commit = useCallback(
    (next) => {
      dataRef.current = next;
      if (user?.id) store.setData(user.id, next);
      setDataState(next);
      return next;
    },
    [user]
  );

  const updateData = useCallback(
    (fn) => {
      const cur = dataRef.current;
      if (!cur) return cur;
      const next = typeof fn === 'function' ? fn(cur) : fn;
      return commit(next);
    },
    [commit]
  );

  /* ---------------- auth ---------------- */

  const signup = useCallback(async ({ name, email, password }) => {
    const u = await store.createUser({ name, email, password });
    store.setSession(u.id);
    let d = store.getData(u.id);
    d = ensureRivals(ensureQuests(d));
    store.setData(u.id, d);
    dataRef.current = d;
    setUser(u);
    setDataState(d);
    return u;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const u = store.findUserByEmail(email);
    const hash = await sha256(password);
    if (!u || u.passHash !== hash) throw new Error('Invalid email or password.');
    store.setSession(u.id);
    let d = store.getData(u.id);
    d = ensureRivals(driftRivals(ensureQuests(d)));
    store.setData(u.id, d);
    dataRef.current = d;
    setUser(u);
    setDataState(d);
    return u;
  }, []);

  const logout = useCallback(() => {
    store.clearSession();
    dataRef.current = null;
    setUser(null);
    setDataState(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!user?.id) return;
    try {
      await idbDelPrefix(user.id);
    } catch {
      /* storage may be unavailable */
    }
    store.deleteUser(user.id);
    dataRef.current = null;
    setUser(null);
    setDataState(null);
  }, [user]);

  /* ---------------- materials ---------------- */

  const addMaterial = useCallback(
    (meta) => {
      let created = null;
      updateData((d) => {
        created = bumpStat({ ...d, materials: { ...d.materials, [meta.id]: meta } }, 'uploads', 1);
        return created;
      });
      return created;
    },
    [updateData]
  );

  const updateMaterial = useCallback(
    (id, patch) => {
      updateData((d) =>
        d.materials[id] ? { ...d, materials: { ...d.materials, [id]: { ...d.materials[id], ...patch } } } : d
      );
    },
    [updateData]
  );

  const deleteMaterial = useCallback(
    async (id) => {
      try {
        await idbDel(`${user.id}:${id}`);
      } catch {
        /* ignore */
      }
      updateData((d) => {
        const materials = { ...d.materials };
        delete materials[id];
        return { ...d, materials };
      });
    },
    [updateData, user]
  );

  /* ---------------- activity & rewards ---------------- */

  const touchActivity = useCallback(
    (minutes = 0) => {
      updateData((d) => {
        const t = todayStr();
        let d2 = {
          ...d,
          activityDates: d.activityDates.includes(t) ? d.activityDates : [...d.activityDates, t],
        };
        if (minutes > 0) {
          d2 = {
            ...d2,
            studyLog: [...(d2.studyLog || []), { ts: Date.now(), minutes }],
          };
          d2 = bumpStat(d2, 'minutesStudied', Math.round(minutes));
        }
        return d2;
      });
    },
    [updateData]
  );

  const awardXp = useCallback(
    (amount, reason = '') => {
      updateData((d) => ({ ...d, xp: d.xp + amount }));
      toast(`+${amount} XP${reason ? ` · ${reason}` : ''}`, 'xp');
    },
    [updateData, toast]
  );

  const logQuest = useCallback(
    (type, amount = 1) => {
      const cur = dataRef.current;
      if (!cur) return;
      const res = applyQuestProgress(cur, type, amount);
      let d2 = res.data;
      const ach = checkAchievements(d2);
      d2 = ach.data;
      commit(d2);
      res.claimed.forEach((it) => toast(`Quest complete: ${it.text} · +${it.xp} XP`, 'xp'));
      ach.unlocked.forEach((a) => toast(`Achievement unlocked: ${a.name}`, 'success'));
    },
    [commit, toast]
  );

  const bumpStatEvent = useCallback(
    (key, by = 1) => {
      const cur = dataRef.current;
      if (!cur) return;
      commit(bumpStat(cur, key, by));
    },
    [commit]
  );

  const runAchCheck = useCallback(() => {
    const cur = dataRef.current;
    if (!cur) return;
    const { data: d2, unlocked } = checkAchievements(cur);
    if (unlocked.length) {
      commit(d2);
      unlocked.forEach((a) => toast(`Achievement unlocked: ${a.name}${a.xp ? ` · +${a.xp} XP` : ''}`, 'success'));
    }
  }, [commit, toast]);

  /* ---------------- tab memory ---------------- */

  const setTabPath = useCallback((key, path) => {
    setTabPaths((prev) => (prev[key] === path ? prev : { ...prev, [key]: path }));
  }, []);

  const value = {
    user,
    data,
    toasts,
    toast,
    updateData,
    signup,
    login,
    logout,
    deleteAccount,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    touchActivity,
    awardXp,
    logQuest,
    bumpStatEvent,
    runAchCheck,
    tabPaths,
    setTabPath,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
