export type Hall = "gat" | "alpha" | "zulu" | "mma2" | "unsure";
export type Cabin = "economy" | "business";
export type Bag = "checked" | "cabin";
export type DayOffset = 0 | 1;
export type TabId = "now" | "road" | "lagos" | "kano" | "kit";

export type TripState = {
  depart: string;
  day: DayOffset;
  flight: string;
  hall: Hall;
  cabin: Cabin;
  bag: Bag;
  done: Record<string, boolean>;
};

export const DEFAULT_TRIP: TripState = {
  depart: "",
  day: 0,
  flight: "",
  hall: "unsure",
  cabin: "economy",
  bag: "checked",
  done: {},
};

export type LagosParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: string;
};

export function lagosParts(date = new Date()): LagosParts {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const map: Record<string, string> = {};
  for (const part of fmt.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
    weekday: map.weekday ?? "",
  };
}

function shiftDate(year: number, month: number, day: number, days: number) {
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  };
}

/** Lagos is UTC+1 all year. */
export function lagosInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
) {
  return new Date(Date.UTC(year, month - 1, day, hour - 1, minute, 0));
}

export function departureInstant(depart: string, day: DayOffset, now = new Date()) {
  const match = /^(\d{2}):(\d{2})$/.exec(depart);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  const today = lagosParts(now);
  const date = shiftDate(today.year, today.month, today.day, day);
  return lagosInstant(date.year, date.month, date.day, hour, minute);
}

export function clock(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function dayLabel(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

function driveForHour(hour: number) {
  if (hour >= 6 && hour < 10) return 90;
  if (hour >= 15 && hour < 20) return 95;
  if (hour >= 21 || hour < 5) return 35;
  return 50;
}

export type Plan = {
  depart: Date;
  leaveAt: Date;
  doorAt: Date;
  openAt: Date;
  closeAt: Date;
  landAt: Date;
  drive: number;
  door: number;
};

export function buildPlan(depart: Date, bag: Bag): Plan {
  const door = bag === "cabin" ? 90 : 135;
  let drive = 60;
  for (let i = 0; i < 3; i += 1) {
    const leave = new Date(depart.getTime() - (door + drive) * 60_000);
    drive = driveForHour(lagosParts(leave).hour);
  }
  return {
    depart,
    leaveAt: new Date(depart.getTime() - (door + drive) * 60_000),
    doorAt: new Date(depart.getTime() - door * 60_000),
    openAt: new Date(depart.getTime() - 180 * 60_000),
    closeAt: new Date(depart.getTime() - 45 * 60_000),
    landAt: new Date(depart.getTime() + 105 * 60_000),
    drive,
    door,
  };
}

export type Phase = "unset" | "prep" | "road" | "terminal" | "airside" | "air" | "kano";

export function phaseOf(now: Date, plan: Plan | null): Phase {
  if (!plan) return "unset";
  if (now < plan.leaveAt) return "prep";
  if (now < plan.doorAt) return "road";
  if (now < plan.closeAt) return "terminal";
  if (now < plan.depart) return "airside";
  if (now < plan.landAt) return "air";
  return "kano";
}

export function formatSpan(ms: number) {
  const late = ms < 0;
  const total = Math.max(1, Math.round(Math.abs(ms) / 60_000));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const body = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  return late ? `${body} late` : body;
}

export function terminalName(hall: Hall) {
  if (hall === "mma2") return "MMA2";
  if (hall === "alpha") return "GAT · Alpha";
  if (hall === "zulu") return "GAT · Zulu";
  if (hall === "gat") return "GAT · old domestic";
  return "Confirm on ticket";
}

export function usesMma2(hall: Hall) {
  return hall === "mma2";
}

export function driverScript(hall: Hall) {
  if (usesMma2(hall)) {
    return "MMA2, Murtala Muhammed Airport, Ikeja. Air Peace domestic. Not the old GAT. Not the international terminal. From Somolu: Ikorodu Road toward Maryland, then Mobolaji Bank Anthony Way, then Airport Road.";
  }
  const hallLine =
    hall === "alpha"
      ? " Air Peace Alpha hall."
      : hall === "zulu"
        ? " Air Peace Zulu hall."
        : " Air Peace. If you know the hall, say Alpha or Zulu.";
  return `Air Peace, Old Domestic Terminal, GAT, also called MM1, Murtala Muhammed Airport, Ikeja.${hallLine} NOT MMA2. NOT the international terminal. From Somolu: Ikorodu Road toward Maryland, then Mobolaji Bank Anthony Way, then Airport Road. At the airport junction say local, old domestic.`;
}

export const MAPS = {
  gat: "https://www.google.com/maps/dir/?api=1&origin=Somolu%2C+Lagos%2C+Nigeria&destination=General+Aviation+Terminal%2C+Murtala+Muhammed+International+Airport%2C+Ikeja&travelmode=driving",
  mma2: "https://www.google.com/maps/dir/?api=1&origin=Somolu%2C+Lagos%2C+Nigeria&destination=MMA2+Murtala+Muhammed+Airport+2+Ikeja&travelmode=driving",
  kano: "https://www.google.com/maps/dir/?api=1&destination=Mallam+Aminu+Kano+International+Airport&travelmode=driving",
  airpeace: "https://flyairpeace.com/",
};

export const CONTACTS = [
  { label: "Air Peace", detail: "Call centre", href: "tel:+2342013438133", value: "+234 201 343 8133" },
  { label: "Air Peace UK line", detail: "If the Lagos line is busy", href: "tel:+442037693665", value: "+44 20 3769 3665" },
  { label: "Emergency", detail: "Nigeria, 112", href: "tel:112", value: "112" },
];

export type Step = { id: string; title: string; detail: string };

export const PREP_STEPS: Step[] = [
  {
    id: "p-ticket",
    title: "Screenshot the ticket",
    detail: "Save the booking reference, the departure time, and the terminal name. Phone signal inside the hall is uneven.",
  },
  {
    id: "p-id",
    title: "Photo ID in one pocket",
    detail: "Passport, NIN slip or card, driver’s licence, or voter’s card. Keep it with your phone, not in the checked bag.",
  },
  {
    id: "p-bag",
    title: "Weigh the suitcase at home",
    detail: "Economy is usually 20 kg and business 30 kg since April 2026. The kilogram printed on your booking is the one the scale uses. Older Air Peace pages still say 15 kg.",
  },
  {
    id: "p-pay",
    title: "Money for extra kilos",
    detail: "About ₦1,000 per kilogram over the allowance, paid at the airport before check-in. Take a second way to pay in case POS is down.",
  },
  {
    id: "p-power",
    title: "Power bank in the cabin bag",
    detail: "Lithium batteries stay with you. Do not put a power bank in checked luggage.",
  },
];

export const ROAD_STEPS: Step[] = [
  {
    id: "r-maps",
    title: "Open the map before you sit down",
    detail: "Somolu to the named terminal, not a generic “Murtala Muhammed Airport” pin. That pin often lands on the international side.",
  },
  {
    id: "r-line",
    title: "Ikorodu Road, then Maryland",
    detail: "Westbound toward Maryland. At Maryland take Mobolaji Bank Anthony Way toward Ikeja and the airport, not a turn back to the Island.",
  },
  {
    id: "r-junction",
    title: "Answer the junction question",
    detail: "Drivers get asked local or international. Say the building name out loud. GAT and MMA2 are not the same drop-off.",
  },
];

export const LAGOS_STEPS: Step[] = [
  {
    id: "l-hall",
    title: "Join the right Air Peace queue",
    detail: "Alpha and Zulu are separate counters in the old domestic complex. If the ticket names one, use that hall. If it does not, ask “Kano — which hall?” before you queue.",
  },
  {
    id: "l-counter",
    title: "Check in and tag the bag",
    detail: "Domestic counters open 3 hours before departure and close 45 minutes before. Online check-in, if the app offers it, does not skip bag drop.",
  },
  {
    id: "l-tag",
    title: "Photograph the bag tag",
    detail: "You will match that stub in Kano. If the belt comes up empty, the photo is what baggage services asks for.",
  },
  {
    id: "l-security",
    title: "Security, then the gate",
    detail: "Empty your water bottle. Laptop and belt out if they ask. After the check, refill if you want and stay where you can hear the Kano call.",
  },
];

export const KANO_STEPS: Step[] = [
  {
    id: "k-walk",
    title: "Domestic arrival, no immigration",
    detail: "Lagos to Kano is an internal flight. Follow the cabin flow to baggage reclaim. You do not queue for passport control.",
  },
  {
    id: "k-belt",
    title: "Claim the bag, or report it there",
    detail: "Read the carousel for your flight. If it does not come, go to Air Peace baggage services before you leave the hall and take a written report number.",
  },
  {
    id: "k-ride",
    title: "Leave with a fare you can see",
    detail: "Bolt picks up at Kano airport. Taxis wait outside. Agree the price before the bag goes in the boot. Ignore anyone who takes the handle unasked.",
  },
];

export const ALL_STEPS: Step[] = [...PREP_STEPS, ...ROAD_STEPS, ...LAGOS_STEPS, ...KANO_STEPS];

export function allowance(cabin: Cabin) {
  return cabin === "business"
    ? { checked: "30 kg", cabinBag: "about 10 kg", note: "Business, domestic" }
    : { checked: "20 kg", cabinBag: "about 6 kg", note: "Economy, domestic" };
}
