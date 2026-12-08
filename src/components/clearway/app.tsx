import { useState } from "react";
import {
  AlertTriangle,
  Backpack,
  Car,
  Check,
  Clock,
  Copy,
  MapPin,
  Phone,
  PlaneLanding,
  PlaneTakeoff,
} from "lucide-react";
import {
  ALL_STEPS,
  allowance,
  clock,
  CONTACTS,
  dayLabel,
  driverScript,
  formatSpan,
  KANO_STEPS,
  LAGOS_STEPS,
  lagosParts,
  MAPS,
  phaseOf,
  PREP_STEPS,
  ROAD_STEPS,
  terminalName,
  usesMma2,
  type Hall,
  type Step,
  type TabId,
} from "@/lib/clearway/model";
import { useTrip } from "@/lib/clearway/use-trip";

const TABS: { id: TabId; label: string; icon: typeof Clock }[] = [
  { id: "now", label: "Now", icon: Clock },
  { id: "road", label: "Road", icon: Car },
  { id: "lagos", label: "Lagos", icon: PlaneTakeoff },
  { id: "kano", label: "Kano", icon: PlaneLanding },
  { id: "kit", label: "Kit", icon: Backpack },
];

const HALLS: { id: Hall; label: string }[] = [
  { id: "unsure", label: "Not on my ticket yet" },
  { id: "gat", label: "GAT / old domestic / MM1" },
  { id: "alpha", label: "GAT Alpha hall" },
  { id: "zulu", label: "GAT Zulu hall" },
  { id: "mma2", label: "Ticket says MMA2" },
];

export function ClearwayApp() {
  const { trip, patch, toggle, reset, now, plan } = useTrip();
  const [tab, setTab] = useState<TabId>("now");
  const phase = phaseOf(now, plan);
  const doneCount = ALL_STEPS.filter((step) => trip.done[step.id]).length;
  const lagos = lagosParts(now);

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="mx-auto flex max-w-lg items-end justify-between px-5 pt-6 pb-2">
        <div>
          <p className="font-display text-2xl leading-none tracking-tight">Clearway</p>
          <p className="mt-1 text-sm text-muted">Somolu → Ikeja → Kano</p>
        </div>
        <p className="text-right text-sm text-muted">
          <span className="block font-medium text-fg tabular-nums">
            {String(lagos.hour).padStart(2, "0")}:{String(lagos.minute).padStart(2, "0")}
          </span>
          Lagos time
        </p>
      </header>

      <main className="mx-auto flex max-w-lg flex-col gap-4 px-5 pt-3 pb-28">
        {tab === "now" && (
          <NowPane
            trip={trip}
            patch={patch}
            plan={plan}
            now={now}
            phase={phase}
            doneCount={doneCount}
            onOpen={(next) => setTab(next)}
          />
        )}
        {tab === "road" && <RoadPane hall={trip.hall} />}
        {tab === "lagos" && (
          <LagosPane hall={trip.hall} cabin={trip.cabin} bag={trip.bag} done={trip.done} toggle={toggle} />
        )}
        {tab === "kano" && <KanoPane done={trip.done} toggle={toggle} />}
        {tab === "kit" && (
          <KitPane
            done={trip.done}
            toggle={toggle}
            onReset={reset}
            doneCount={doneCount}
          />
        )}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 border-t border-muted/20 bg-surface"
        aria-label="Sections"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${
                  active ? "text-accent" : "text-muted"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="size-5" strokeWidth={1.75} />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function NowPane({
  trip,
  patch,
  plan,
  now,
  phase,
  doneCount,
  onOpen,
}: {
  trip: ReturnType<typeof useTrip>["trip"];
  patch: ReturnType<typeof useTrip>["patch"];
  plan: ReturnType<typeof useTrip>["plan"];
  now: Date;
  phase: ReturnType<typeof phaseOf>;
  doneCount: number;
  onOpen: (tab: TabId) => void;
}) {
  const next = ALL_STEPS.find((step) => !trip.done[step.id]);
  const targetTab: TabId = !next
    ? "kano"
    : next.id.startsWith("p-")
      ? "kit"
      : next.id.startsWith("r-")
        ? "road"
        : next.id.startsWith("l-")
          ? "lagos"
          : "kano";

  return (
    <>
      <section className="rounded-3xl bg-surface px-5 py-5">
        <div className="flex items-center justify-between text-xs tracking-wide text-muted uppercase">
          <span>Air Peace · domestic</span>
          <span>{terminalName(trip.hall)}</span>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div>
            <p className="font-display text-3xl leading-none">LOS</p>
            <p className="mt-1 text-sm text-muted">Lagos</p>
          </div>
          <div className="h-px flex-1 bg-accent/70" />
          <PlaneTakeoff className="size-4 text-accent" strokeWidth={1.75} />
          <div className="h-px flex-1 bg-muted/30" />
          <div className="text-right">
            <p className="font-display text-3xl leading-none">KAN</p>
            <p className="mt-1 text-sm text-muted">Kano</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted">
          About 1 hour 30 to 1 hour 45 in the air. December is harmattan — dust can delay or divert Kano. Watch Air Peace messages until you are down.
        </p>
      </section>

      {plan ? (
        <section className="rounded-3xl bg-surface px-5 py-5">
          <p className="text-xs tracking-wide text-muted uppercase">Leave Somolu by</p>
          <p className="mt-2 font-display text-5xl leading-none text-accent tabular-nums">
            {clock(plan.leaveAt)}
          </p>
          <p className="mt-2 text-sm text-fg">
            {phase === "prep" && `${formatSpan(plan.leaveAt.getTime() - now.getTime())} from now`}
            {phase === "road" && "You should be on the road."}
            {phase === "terminal" && "You should be inside the terminal."}
            {phase === "airside" && "Counter is closed or about to close. Be at the gate."}
            {phase === "air" && "Wheels-up window. If you are not onboard, call Air Peace."}
            {phase === "kano" && "You should be in Kano, or close to it."}
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <Fact label="At the door" value={clock(plan.doorAt)} />
            <Fact label="Counter closes" value={clock(plan.closeAt)} />
            <Fact label="Wheels up" value={clock(plan.depart)} />
            <Fact label="Kano, about" value={clock(plan.landAt)} />
          </dl>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            {plan.drive} min on the road for this hour, then {plan.door} min at the airport before departure.
            {trip.bag === "cabin"
              ? " Cabin bag only, so the door time is tighter."
              : " Checked bag, so give the GAT queue the longer window."}
            {" "}
            {dayLabel(plan.depart)}. Rain or a Tuesday crush: leave earlier than this, not later.
          </p>
        </section>
      ) : (
        <section className="rounded-3xl border border-accent/50 bg-surface px-5 py-5">
          <p className="font-display text-2xl leading-tight">Set the time on your ticket</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            The leave-by clock stays blank until this matches your booking. Do not use a sample time.
          </p>
        </section>
      )}

      <section className="rounded-3xl bg-surface px-5 py-5">
        <p className="text-xs tracking-wide text-muted uppercase">Your booking</p>
        <label className="mt-4 block text-sm text-muted" htmlFor="depart">
          Departure, Lagos time
        </label>
        <input
          id="depart"
          type="time"
          value={trip.depart}
          onChange={(event) => patch({ depart: event.target.value })}
          className="mt-2 h-12 w-full rounded-2xl border border-muted/30 bg-bg px-3 text-lg text-fg tabular-nums"
        />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => patch({ day: 0 })}
            className={`h-11 rounded-2xl text-sm ${trip.day === 0 ? "bg-accent text-bg" : "bg-bg text-fg"}`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => patch({ day: 1 })}
            className={`h-11 rounded-2xl text-sm ${trip.day === 1 ? "bg-accent text-bg" : "bg-bg text-fg"}`}
          >
            Tomorrow
          </button>
        </div>
        <label className="mt-4 block text-sm text-muted" htmlFor="flight">
          Flight number, optional
        </label>
        <input
          id="flight"
          value={trip.flight}
          placeholder="As printed, e.g. P4…"
          onChange={(event) => patch({ flight: event.target.value.slice(0, 12) })}
          className="mt-2 h-12 w-full rounded-2xl border border-muted/30 bg-bg px-3 text-fg placeholder:text-muted"
        />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => patch({ cabin: "economy" })}
            className={`h-11 rounded-2xl text-sm ${trip.cabin === "economy" ? "bg-accent text-bg" : "bg-bg text-fg"}`}
          >
            Economy
          </button>
          <button
            type="button"
            onClick={() => patch({ cabin: "business" })}
            className={`h-11 rounded-2xl text-sm ${trip.cabin === "business" ? "bg-accent text-bg" : "bg-bg text-fg"}`}
          >
            Business
          </button>
          <button
            type="button"
            onClick={() => patch({ bag: "checked" })}
            className={`h-11 rounded-2xl text-sm ${trip.bag === "checked" ? "bg-accent text-bg" : "bg-bg text-fg"}`}
          >
            Checked bag
          </button>
          <button
            type="button"
            onClick={() => patch({ bag: "cabin" })}
            className={`h-11 rounded-2xl text-sm ${trip.bag === "cabin" ? "bg-accent text-bg" : "bg-bg text-fg"}`}
          >
            Cabin only
          </button>
        </div>
        <label className="mt-4 block text-sm text-muted" htmlFor="hall">
          Terminal on the ticket
        </label>
        <select
          id="hall"
          value={trip.hall}
          onChange={(event) => patch({ hall: event.target.value as Hall })}
          className="mt-2 h-12 w-full rounded-2xl border border-muted/30 bg-bg px-3 text-fg"
        >
          {HALLS.map((hall) => (
            <option key={hall.id} value={hall.id}>
              {hall.label}
            </option>
          ))}
        </select>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Air Peace Kano flights have been leaving the old domestic terminal, GAT, not the international building. Airlines move halls. If the ticket disagrees with this guide, follow the ticket.
        </p>
      </section>

      {next && (
        <button
          type="button"
          onClick={() => onOpen(targetTab)}
          className="rounded-3xl bg-accent px-5 py-4 text-left text-bg"
        >
          <p className="text-xs tracking-wide uppercase opacity-80">
            Next · {doneCount} of {ALL_STEPS.length} done
          </p>
          <p className="mt-1 font-display text-2xl leading-tight">{next.title}</p>
          <p className="mt-1 text-sm leading-relaxed">{next.detail}</p>
        </button>
      )}
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-bg px-3 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-lg tabular-nums">{value}</dd>
    </div>
  );
}

function RoadPane({ hall }: { hall: Hall }) {
  const mma2 = usesMma2(hall);
  const map = mma2 ? MAPS.mma2 : MAPS.gat;
  return (
    <>
      <section className="rounded-3xl bg-surface px-5 py-5">
        <p className="text-xs tracking-wide text-muted uppercase">Drop-off</p>
        <p className="mt-2 font-display text-3xl leading-tight">
          {mma2 ? "MMA2, not GAT" : "Old domestic. Not MMA2."}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Somolu to the airport is roughly 12–18 km. Off-peak it can be under 40 minutes. From about 7–10am and 4–8pm, plan on 90 minutes. Uber no longer runs in Nigeria. Use Bolt or inDrive, or a driver you already know.
        </p>
        <a
          href={map}
          target="_blank"
          rel="noreferrer"
          className="mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent text-sm font-medium text-bg"
        >
          <MapPin className="size-4" strokeWidth={1.75} />
          Open Somolu to {mma2 ? "MMA2" : "GAT"}
        </a>
      </section>

      <CopyCard label="Paste this to your driver" text={driverScript(hall)} />

      <ol className="flex flex-col gap-3">
        {ROAD_BEATS.map((beat, index) => (
          <li key={beat.title} className="rounded-3xl bg-surface px-5 py-4">
            <p className="text-xs text-accent tabular-nums">0{index + 1}</p>
            <p className="mt-1 font-medium">{beat.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{beat.body}</p>
          </li>
        ))}
      </ol>

      <section className="rounded-3xl border border-accent/40 bg-surface px-5 py-5">
        <div className="flex items-center gap-2 text-accent">
          <AlertTriangle className="size-4" strokeWidth={1.75} />
          <p className="text-sm font-medium">Wrong building costs the flight</p>
        </div>
        <ul className="mt-3 flex flex-col gap-3 text-sm leading-relaxed">
          <li>
            <span className="text-fg">MMA2, Bi-Courtney, multi-storey car park.</span>{" "}
            <span className="text-muted">
              Newer private terminal. Get out only if your ticket says MMA2.
            </span>
          </li>
          <li>
            <span className="text-fg">International, Terminal 2, passport hall.</span>{" "}
            <span className="text-muted">Stay in the car. This flight does not leave from there.</span>
          </li>
          <li>
            <span className="text-fg">Older building, Air Peace, Alpha or Zulu.</span>{" "}
            <span className="text-muted">
              This is GAT, the usual Air Peace Kano side. Confirm the hall before you queue.
            </span>
          </li>
        </ul>
      </section>
    </>
  );
}

const ROAD_BEATS = [
  {
    title: "Out of Somolu toward Ikorodu Road",
    body: "From Bajulaiye, Pedro, Igbobi or the heart of Somolu, go west toward Maryland. Do not take Third Mainland. The airport is northwest of you, through Ikeja.",
  },
  {
    title: "Maryland, then Mobolaji Bank Anthony",
    body: "Stay with Ikorodu Road into Maryland. Take Mobolaji Bank Anthony Way toward Ikeja and the airport. That road is the clean line from the mainland side.",
  },
  {
    title: "Ikeja into Airport Road",
    body: "You pass the Ikeja side and join the airport approach. Construction on the access roads has been adding delays in 2026. The clock in Now already assumes a slow hour if you are travelling in the rush.",
  },
  {
    title: "Say the building, then get out",
    body: "At the first airport junction: local, and the terminal name. Curbside drop is enough. Do not follow a tout into a car park “shortcut”.",
  },
];

function LagosPane({
  hall,
  cabin,
  bag,
  done,
  toggle,
}: {
  hall: Hall;
  cabin: "economy" | "business";
  bag: "checked" | "cabin";
  done: Record<string, boolean>;
  toggle: (id: string) => void;
}) {
  const bags = allowance(cabin);
  return (
    <>
      <section className="rounded-3xl bg-surface px-5 py-5">
        <p className="text-xs tracking-wide text-muted uppercase">Until you are airside</p>
        <p className="mt-2 font-display text-3xl leading-tight">
          {usesMma2(hall) ? "Air Peace at MMA2" : "Air Peace at GAT"}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Check-in opens 3 hours before departure and shuts 45 minutes before. Walk in with time for the queue, not at the closing minute. {bags.note}: checked {bags.checked}
          {bag === "cabin" ? ", and you are travelling cabin-only" : ""}, cabin bag {bags.cabinBag}, plus a small personal item. One domestic cabin bag is often limited to about 45 × 33 × 20 cm. The line on your booking overrides every number here.
        </p>
      </section>
      <StepList steps={LAGOS_STEPS} done={done} toggle={toggle} />
      <section className="rounded-3xl bg-surface px-5 py-5 text-sm leading-relaxed text-muted">
        <p className="font-medium text-fg">What to hold out at the counter</p>
        <p className="mt-2">
          Booking reference and a photo ID. If your ID is not a passport, NIN, licence or voter’s card, call Air Peace before you leave Somolu.
        </p>
        <p className="mt-3">
          After security, read the screens for your flight number{` `}
          and sit where you can hear “Kano”. Boarding is often a general call, not a quiet row-by-row. Gate numbers move. Follow the screen, not a number you saw an hour ago.
        </p>
      </section>
    </>
  );
}

function KanoPane({
  done,
  toggle,
}: {
  done: Record<string, boolean>;
  toggle: (id: string) => void;
}) {
  return (
    <>
      <section className="rounded-3xl bg-surface px-5 py-5">
        <p className="text-xs tracking-wide text-muted uppercase">Mallam Aminu Kano</p>
        <p className="mt-2 font-display text-3xl leading-tight">You are in the city already</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The airport sits on the northern side of Kano. Sabon Gari, Bompai and Nassarawa GRA are a short ride. The old city — Kurmi Market, Kofar Mata — takes longer through traffic. Domestic and international use the same complex; your exit is the domestic arrival, not the Hajj lane.
        </p>
        <a
          href={MAPS.kano}
          target="_blank"
          rel="noreferrer"
          className="mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent text-sm font-medium text-bg"
        >
          <MapPin className="size-4" strokeWidth={1.75} />
          Map from the airport
        </a>
      </section>
      <StepList steps={KANO_STEPS} done={done} toggle={toggle} />
      <CopyCard
        label="Say this outside arrivals"
        text="Mallam Aminu Kano International Airport, domestic arrival. I need a ride into town. Tell me the fare before the bag goes in the boot."
      />
      <section className="rounded-3xl border border-accent/40 bg-surface px-5 py-5 text-sm leading-relaxed">
        <p className="font-medium text-fg">If the bag is not on the belt</p>
        <p className="mt-2 text-muted">
          Stay until the belt stops. Then Air Peace baggage services, inside the hall, before the public door. Ask for a written report and keep the number. Call +234 201 343 8133 if the desk is unattended. Do not let a stranger “help” the bag out of your sight.
        </p>
      </section>
      <section className="rounded-3xl bg-surface px-5 py-5 text-sm leading-relaxed text-muted">
        December afternoons are warm and dry, evenings cooler, and the haze can be thick. Kano is more conservative than Lagos. Covered shoulders are an easy default once you leave the terminal.
      </section>
    </>
  );
}

function KitPane({
  done,
  toggle,
  onReset,
  doneCount,
}: {
  done: Record<string, boolean>;
  toggle: (id: string) => void;
  onReset: () => void;
  doneCount: number;
}) {
  return (
    <>
      <section className="rounded-3xl bg-surface px-5 py-5">
        <p className="text-xs tracking-wide text-muted uppercase">Before you lock the door</p>
        <p className="mt-2 font-display text-3xl leading-tight">
          {doneCount} of {ALL_STEPS.length}
        </p>
        <p className="mt-2 text-sm text-muted">Ticks stay on this phone.</p>
      </section>
      <StepList steps={PREP_STEPS} done={done} toggle={toggle} />
      <section className="flex flex-col gap-2">
        {CONTACTS.map((contact) => (
          <a
            key={contact.href}
            href={contact.href}
            className="flex min-h-16 items-center justify-between gap-3 rounded-3xl bg-surface px-5 py-3"
          >
            <span>
              <span className="block font-medium">{contact.label}</span>
              <span className="text-sm text-muted">{contact.detail}</span>
            </span>
            <span className="flex items-center gap-2 text-sm text-accent">
              <Phone className="size-4" strokeWidth={1.75} />
              {contact.value}
            </span>
          </a>
        ))}
        <a
          href={MAPS.airpeace}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 items-center justify-center rounded-2xl bg-bg text-sm text-fg"
        >
          Open flyairpeace.com
        </a>
      </section>
      <button
        type="button"
        onClick={onReset}
        className="h-12 rounded-2xl text-sm text-muted"
      >
        Clear times and ticks
      </button>
      <p className="text-xs leading-relaxed text-muted">
        Terminals and allowances change. This pack is a field note for a domestic Air Peace Lagos–Kano trip, checked against 2026 passenger guides. Your ticket, the airline text, and the staff in front of you win if they differ.
      </p>
    </>
  );
}

function StepList({
  steps,
  done,
  toggle,
}: {
  steps: Step[];
  done: Record<string, boolean>;
  toggle: (id: string) => void;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {steps.map((step) => {
        const on = Boolean(done[step.id]);
        return (
          <li key={step.id}>
            <button
              type="button"
              onClick={() => toggle(step.id)}
              aria-pressed={on}
              className="flex w-full scroll-mb-28 gap-3 rounded-3xl bg-surface px-4 py-4 text-left"
            >
              <span
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border ${
                  on ? "border-accent bg-accent text-bg" : "border-muted/40 text-transparent"
                }`}
              >
                <Check className="size-3.5" strokeWidth={2.5} />
              </span>
              <span>
                <span className={`block font-medium ${on ? "text-muted line-through" : ""}`}>
                  {step.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{step.detail}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function CopyCard({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <section className="rounded-3xl bg-surface px-5 py-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            } catch {
              setCopied(false);
            }
          }}
          className="flex h-10 items-center gap-2 rounded-2xl bg-bg px-3 text-sm text-fg"
        >
          <Copy className="size-4" strokeWidth={1.75} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-3 text-sm leading-relaxed">{text}</p>
    </section>
  );
}
