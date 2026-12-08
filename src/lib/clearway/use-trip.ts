import { useEffect, useState } from "react";
import {
  buildPlan,
  DEFAULT_TRIP,
  departureInstant,
  type TripState,
} from "./model";

const KEY = "clearway-trip-v1";

function load(): TripState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_TRIP;
    const parsed = JSON.parse(raw) as Partial<TripState>;
    return {
      ...DEFAULT_TRIP,
      ...parsed,
      done: { ...DEFAULT_TRIP.done, ...(parsed.done ?? {}) },
    };
  } catch {
    return DEFAULT_TRIP;
  }
}

export function useTrip() {
  const [trip, setTrip] = useState<TripState>(DEFAULT_TRIP);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setTrip(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEY, JSON.stringify(trip));
  }, [trip, ready]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const departAt = departureInstant(trip.depart, trip.day, now);
  const plan = departAt ? buildPlan(departAt, trip.bag) : null;

  function patch(partial: Partial<TripState>) {
    setTrip((current) => ({ ...current, ...partial }));
  }

  function toggle(id: string) {
    setTrip((current) => ({
      ...current,
      done: { ...current.done, [id]: !current.done[id] },
    }));
  }

  function reset() {
    setTrip(DEFAULT_TRIP);
  }

  return { trip, patch, toggle, reset, now, plan, ready };
}
