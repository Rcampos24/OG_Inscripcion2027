import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  AttendanceRecord,
  Player,
  RegistrationInput,
  RegistrationRecord,
  Settings,
} from '../types';
import { mockAttendance, mockPlayers, mockRegistrations } from '../data/mockData';
import { medicalSummary } from '@/lib/registration';
import { normalizeCategory } from '@/lib/category';
import {
  callAppsScript,
  isConfigured,
  loadSettings,
  saveSettings,
} from '../data/appsScript';

interface DataContextValue {
  settings: Settings;
  updateSettings: (s: Settings) => void;
  configured: boolean;

  players: Player[];
  attendance: AttendanceRecord[];
  registrations: RegistrationRecord[];

  loading: boolean;
  syncing: boolean;
  error: string | null;

  syncFromSheets: () => Promise<void>;
  testSync: () => Promise<{ ok: boolean; players: number; attendance: number; registrations: number; error?: string }>;

  saveAttendance: (records: AttendanceRecord[]) => Promise<void>;
  registerPlayer: (input: RegistrationInput) => Promise<{ ok: boolean; error?: string }>;
  syncReportToSheets: (rows: Record<string, unknown>[]) => Promise<{ ok: boolean; error?: string }>;
}

const DataContext = createContext<DataContextValue | null>(null);

// Lleva las categorías que vienen de la hoja (p. ej. "Adulta") al nombre oficial del panel
const withCategory = <T extends { category: Player['category'] }>(rows: T[]): T[] =>
  rows.map((r) => ({ ...r, category: normalizeCategory(r.category) }));

export function DataProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [players, setPlayers] = useState<Player[]>(mockPlayers);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(mockAttendance);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>(mockRegistrations);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const configured = isConfigured(settings);

  const updateSettings = useCallback((s: Settings) => {
    setSettings(s);
    saveSettings(s);
  }, []);

  const syncFromSheets = useCallback(async () => {
    if (!configured) return;
    setSyncing(true);
    setError(null);
    try {
      const res = await callAppsScript<{
        players?: Player[];
        attendance?: AttendanceRecord[];
        registrations?: RegistrationRecord[];
      }>(settings, 'readAll');
      if (res.players) setPlayers(withCategory(res.players));
      if (res.attendance) setAttendance(withCategory(res.attendance));
      if (res.registrations) setRegistrations(withCategory(res.registrations));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al sincronizar');
    } finally {
      setSyncing(false);
    }
  }, [configured, settings]);

  const saveAttendance = useCallback(
    async (records: AttendanceRecord[]) => {
      if (configured) {
        await callAppsScript(settings, 'writeAttendance', { records });
      }
      setAttendance((prev) => {
        const map = new Map(prev.map((r) => [`${r.date}|${r.playerId}`, r]));
        records.forEach((r) => map.set(`${r.date}|${r.playerId}`, r));
        return Array.from(map.values());
      });
    },
    [configured, settings]
  );

  const registerPlayer = useCallback<DataContextValue['registerPlayer']>(
    async (input) => {
      const newPlayer: Player = {
        id: `p-${Date.now()}`,
        fullName: input.fullName,
        rut: input.rut,
        birthDate: input.birthDate,
        category: input.category,
        emergencyContact: `${input.emergencyContactName} · ${input.emergencyContactPhone}`,
        medicalNotes: medicalSummary(input),
      };
      const reg: RegistrationRecord = {
        ...input,
        id: `r-${Date.now()}`,
        timestamp: new Date().toISOString(),
        externalApiStatus: 'Pendiente',
      };
      if (configured) {
        try {
          await callAppsScript(settings, 'writePlayer', { player: newPlayer });
          await callAppsScript(settings, 'writeRegistration', { registration: reg });
        } catch (e) {
          return { ok: false, error: e instanceof Error ? e.message : 'Error' };
        }
      }
      setPlayers((prev) => [...prev, newPlayer]);
      setRegistrations((prev) => [reg, ...prev]);
      return { ok: true };
    },
    [configured, settings]
  );

  const testSync = useCallback<DataContextValue['testSync']>(async () => {
    if (!configured) return { ok: false, players: 0, attendance: 0, registrations: 0, error: 'Apps Script no configurado' };
    try {
      const res = await callAppsScript<{
        players?: Player[];
        attendance?: AttendanceRecord[];
        registrations?: RegistrationRecord[];
      }>(settings, 'readAll');
      const playerCount = res.players?.length ?? 0;
      const attendanceCount = res.attendance?.length ?? 0;
      const regCount = res.registrations?.length ?? 0;
      if (res.players) setPlayers(withCategory(res.players));
      if (res.attendance) setAttendance(withCategory(res.attendance));
      if (res.registrations) setRegistrations(withCategory(res.registrations));
      return { ok: true, players: playerCount, attendance: attendanceCount, registrations: regCount };
    } catch (e) {
      return { ok: false, players: 0, attendance: 0, registrations: 0, error: e instanceof Error ? e.message : 'Error desconocido' };
    }
  }, [configured, settings]);

  const syncReportToSheets = useCallback<DataContextValue['syncReportToSheets']>(
    async (rows) => {
      if (!configured) return { ok: false, error: 'Apps Script no configurado' };
      try {
        await callAppsScript(settings, 'writeReport', { rows });
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : 'Error' };
      }
    },
    [configured, settings]
  );

  // first sync attempt on mount if configured
  useEffect(() => {
    if (configured) {
      syncFromSheets().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      settings,
      updateSettings,
      configured,
      players,
      attendance,
      registrations,
      loading,
      syncing,
      error,
      syncFromSheets,
      testSync,
      saveAttendance,
      registerPlayer,
      syncReportToSheets,
    }),
    [settings, updateSettings, configured, players, attendance, registrations, loading, syncing, error, syncFromSheets, testSync, saveAttendance, registerPlayer, syncReportToSheets]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
