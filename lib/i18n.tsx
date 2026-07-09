"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";

export type Locale = "FR" | "EN";

type Dict = Record<string, { FR: string; EN: string }>;

export const dictionary: Dict = {
  appName: { FR: "EduSphere", EN: "EduSphere" },
  login: { FR: "Connexion", EN: "Login" },
  email: { FR: "Adresse e-mail", EN: "Email" },
  password: { FR: "Mot de passe", EN: "Password" },
  fullName: { FR: "Nom complet", EN: "Full name" },
  phone: { FR: "Téléphone", EN: "Phone" },
  role: { FR: "Rôle", EN: "Role" },
  tenant: { FR: "Établissement", EN: "Tenant" },
  dashboard: { FR: "Tableau de bord", EN: "Dashboard" },
  logout: { FR: "Déconnexion", EN: "Logout" },
  createUser: { FR: "Créer un utilisateur", EN: "Create user" },
  users: { FR: "Utilisateurs", EN: "Users" },
  courses: { FR: "Cours", EN: "Courses" },
  students: { FR: "Étudiants", EN: "Students" },
  attendance: { FR: "Présence", EN: "Attendance" },
  progress: { FR: "Progrès", EN: "Progress" },
  payments: { FR: "Paiements", EN: "Payments" },
  messages: { FR: "Messages", EN: "Messages" },
  documents: { FR: "Documents", EN: "Documents" },
  averageScore: { FR: "Score moyen", EN: "Average score" },
  attendanceRate: { FR: "Taux de présence", EN: "Attendance rate" },
  homework: { FR: "Devoirs", EN: "Homework" },
  pending: { FR: "En attente", EN: "Pending" },
  paid: { FR: "Payé", EN: "Paid" },
  late: { FR: "En retard", EN: "Late" },
  validate: { FR: "Valider", EN: "Validate" },
  send: { FR: "Envoyer", EN: "Send" },
  submit: { FR: "Soumettre", EN: "Submit" },
  subject: { FR: "Matière", EN: "Subject" },
  status: { FR: "Statut", EN: "Status" },
  selectStudent: { FR: "Sélectionner un élève", EN: "Select a student" },
  noData: { FR: "Aucune donnée", EN: "No data" },
};

type I18nContextValue = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: keyof typeof dictionary | string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("FR");
  const t = useCallback(
    (key: string) => dictionary[key]?.[locale] ?? key,
    [locale]
  );
  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
