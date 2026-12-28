"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { INITIAL_SUBMISSIONS } from "@/lib/mock-data";
import type { SubmissionRecord } from "@/types/administration";

export const DEFAULT_ACTIVE_UNIT_ID = "unit-felari";

const STORAGE_KEY_RECORDS = "ksa_ppi_submissions_v2";
const STORAGE_KEY_UNIT = "ksa_ppi_active_unit_v2";

interface SubmissionsContextValue {
  submissions: SubmissionRecord[];
  activeUnitId: string;
  setActiveUnitId: (unitId: string) => void;
  addSubmissions: (newItems: SubmissionRecord[]) => void;
  updateSubmission: (
    id: string,
    updater: (record: SubmissionRecord) => SubmissionRecord
  ) => void;
}

const SubmissionsContext = createContext<SubmissionsContextValue | null>(null);

export function SubmissionsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [submissions, setSubmissions] =
    useState<SubmissionRecord[]>(INITIAL_SUBMISSIONS);
  const [activeUnitId, setActiveUnitIdState] = useState<string>(
    DEFAULT_ACTIVE_UNIT_ID
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedRecords = window.localStorage.getItem(STORAGE_KEY_RECORDS);
      if (savedRecords) {
        const parsed = JSON.parse(savedRecords) as SubmissionRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const savedIds = new Set(parsed.map((r) => r.id));
          const missingDefaults = INITIAL_SUBMISSIONS.filter(
            (r) => !savedIds.has(r.id)
          );
          setSubmissions(
            missingDefaults.length > 0
              ? [...missingDefaults, ...parsed]
              : parsed
          );
        }
      }
      const savedUnit = window.localStorage.getItem(STORAGE_KEY_UNIT);
      if (savedUnit) {
        setActiveUnitIdState(savedUnit);
      }
    } catch {
      // Abaikan jika penyimpanan lokal tidak tersedia.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_RECORDS,
        JSON.stringify(submissions)
      );
      window.localStorage.setItem(STORAGE_KEY_UNIT, activeUnitId);
    } catch {
      // Abaikan jika penyimpanan lokal tidak tersedia.
    }
  }, [activeUnitId, hydrated, submissions]);

  const setActiveUnitId = useCallback((unitId: string) => {
    setActiveUnitIdState(unitId);
  }, []);

  const addSubmissions = useCallback((newItems: SubmissionRecord[]) => {
    if (newItems.length === 0) return;
    setSubmissions((prev) => [...newItems, ...prev]);
    setActiveUnitIdState(newItems[0].unitId);
  }, []);

  const updateSubmission = useCallback(
    (id: string, updater: (record: SubmissionRecord) => SubmissionRecord) => {
      setSubmissions((prev) =>
        prev.map((rec) => (rec.id === id ? updater(rec) : rec))
      );
    },
    []
  );

  return (
    <SubmissionsContext.Provider
      value={{
        submissions,
        activeUnitId,
        setActiveUnitId,
        addSubmissions,
        updateSubmission,
      }}
    >
      {children}
    </SubmissionsContext.Provider>
  );
}

export function useSubmissions() {
  const ctx = useContext(SubmissionsContext);
  if (!ctx) {
    throw new Error(
      "useSubmissions harus digunakan di dalam SubmissionsProvider."
    );
  }
  return ctx;
}
