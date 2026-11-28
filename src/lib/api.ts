// API client for the booking backend.
import type { Appointment, Service, Settings } from "./store";
import { API_BASE_URL } from "../config";

const BASE = API_BASE_URL.replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string } }).error;
    throw new ApiError(res.status, err?.code ?? "unknown", err?.message ?? `HTTP ${res.status}`);
  }
  return data as T;
}

export type PublicSettings = Omit<Settings, "pin">;

export interface Bootstrap {
  settings: PublicSettings;
  services: Service[];
}

export function fetchBootstrap(): Promise<Bootstrap> {
  return request("/api/bootstrap");
}

export interface Slot {
  time: string;
  free: boolean;
}

export function fetchSlots(date: string, durationMin: number): Promise<Slot[]> {
  return request<{ slots: Slot[] }>(`/api/slots?date=${date}&durationMin=${durationMin}`).then(
    (r) => r.slots
  );
}

export function apiBookAppointment(body: {
  date: string;
  time: string;
  serviceId: string;
  clientName: string;
  clientPhone: string;
  note: string;
}): Promise<Appointment> {
  return request<{ appointment: Appointment }>("/api/appointments", {
    method: "POST",
    body: JSON.stringify(body),
  }).then((r) => r.appointment);
}

export function apiLookupAppointments(phone: string): Promise<Appointment[]> {
  return request<{ appointments: Appointment[] }>("/api/appointments/lookup", {
    method: "POST",
    body: JSON.stringify({ phone }),
  }).then((r) => r.appointments);
}

export function apiCancelAppointment(phone: string, id: string): Promise<void> {
  return request("/api/appointments/cancel", {
    method: "POST",
    body: JSON.stringify({ phone, id }),
  }).then(() => undefined);
}

// ---- Master (PIN required) ----

export function apiMasterList(pin: string, from: string, to: string): Promise<Appointment[]> {
  return request<{ appointments: Appointment[] }>("/api/master/appointments/list", {
    method: "POST",
    body: JSON.stringify({ pin, from, to }),
  }).then((r) => r.appointments);
}

export function apiMasterCreate(
  pin: string,
  body: {
    date: string;
    time: string;
    serviceId: string;
    clientName: string;
    clientPhone: string;
    note: string;
    blocked: boolean;
  }
): Promise<Appointment> {
  return request<{ appointment: Appointment }>("/api/master/appointments/create", {
    method: "POST",
    body: JSON.stringify({ pin, ...body }),
  }).then((r) => r.appointment);
}

export function apiMasterUpdate(
  pin: string,
  id: string,
  patch: Partial<Appointment>
): Promise<Appointment> {
  return request<{ appointment: Appointment }>("/api/master/appointments/update", {
    method: "POST",
    body: JSON.stringify({ pin, id, patch }),
  }).then((r) => r.appointment);
}

export function apiMasterDelete(pin: string, id: string): Promise<void> {
  return request("/api/master/appointments/delete", {
    method: "POST",
    body: JSON.stringify({ pin, id }),
  }).then(() => undefined);
}

export function apiMasterSaveServices(pin: string, services: Service[]): Promise<Service[]> {
  return request<{ services: Service[] }>("/api/master/services/save", {
    method: "POST",
    body: JSON.stringify({ pin, services }),
  }).then((r) => r.services);
}

export function apiMasterSaveSettings(pin: string, settings: Settings): Promise<void> {
  return request("/api/master/settings/save", {
    method: "POST",
    body: JSON.stringify({ pin, settings }),
  }).then(() => undefined);
}
