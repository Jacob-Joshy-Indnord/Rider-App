import { ApiError, ForbiddenError, NotFoundError, UnauthorizedError } from "./errors";
import {
  DISPATCHER_ROLE,
  type ConsoleApi,
  type ConsoleUser,
  type Departure,
  type DepartureManifest,
  type ManifestRiderStatus,
  type ManifestStop,
} from "./types";

/**
 * In-memory stand-in for the dispatcher backend, used when
 * CONSOLE_API_MODE=mock (local development and demos only).
 */

interface MockUser extends ConsoleUser {
  password: string;
}

export const MOCK_USERS: readonly MockUser[] = [
  { id: "u-disp-1", name: "Dana Dispatcher", email: "dispatcher@indnord.example", roles: [DISPATCHER_ROLE], password: "dispatch" },
  { id: "u-rider-1", name: "Riley Rider", email: "rider@indnord.example", roles: ["rider"], password: "ride" },
];

const ROUTES = [
  { id: "r-a-metro", name: "Campus A → Metro", stops: ["Campus A Main Gate", "Campus A Library", "Metro Station"] },
  { id: "r-b-metro", name: "Campus B → Metro", stops: ["Campus B Lobby", "Riverside Stop", "Metro Station"] },
  { id: "r-metro-a", name: "Metro → Campus A", stops: ["Metro Station", "Campus A Library", "Campus A Main Gate"] },
  { id: "r-metro-b", name: "Metro → Campus B", stops: ["Metro Station", "Riverside Stop", "Campus B Lobby"] },
] as const;

const RIDER_NAMES = [
  "Aarav Shah", "Bea Lindqvist", "Chen Wei", "Divya Rao", "Emil Novak", "Fatima Khan",
  "Gus Oyelaran", "Hana Sato", "Ivan Petrov", "Jo Martins", "Kai Nguyen", "Lena Fischer",
];

interface MockBooking {
  bookingId: string;
  riderName: string;
  stopIndex: number;
  status: ManifestRiderStatus;
}

interface MockDeparture extends Departure {
  bookings: MockBooking[];
}

const SEED: ReadonlyArray<{ route: number; hour: number; minute: number; booked: number; waitlist: number; status: Departure["status"] }> = [
  { route: 0, hour: 7, minute: 30, booked: 12, waitlist: 0, status: "Completed" },
  { route: 1, hour: 7, minute: 45, booked: 9, waitlist: 0, status: "Completed" },
  { route: 2, hour: 8, minute: 15, booked: 11, waitlist: 0, status: "InProgress" },
  { route: 0, hour: 8, minute: 30, booked: 12, waitlist: 3, status: "Scheduled" },
  { route: 1, hour: 9, minute: 0, booked: 6, waitlist: 0, status: "Scheduled" },
  { route: 3, hour: 9, minute: 30, booked: 4, waitlist: 0, status: "Scheduled" },
  { route: 2, hour: 17, minute: 30, booked: 12, waitlist: 1, status: "Scheduled" },
  { route: 3, hour: 18, minute: 0, booked: 0, waitlist: 0, status: "Scheduled" },
];

function riderStatusFor(departureStatus: Departure["status"], index: number): ManifestRiderStatus {
  if (departureStatus === "Completed") return index % 5 === 4 ? "NoShow" : "Boarded";
  if (departureStatus === "InProgress") return index < 4 ? (index === 2 ? "NoShow" : "Boarded") : "Confirmed";
  return "Confirmed";
}

function seedDepartures(today: Date): MockDeparture[] {
  return SEED.map((seed, i) => {
    const route = ROUTES[seed.route];
    const at = new Date(today);
    at.setHours(seed.hour, seed.minute, 0, 0);
    const bookings: MockBooking[] = Array.from({ length: seed.booked }, (_, n) => ({
      bookingId: `b-${i + 1}-${n + 1}`,
      riderName: RIDER_NAMES[(n + i) % RIDER_NAMES.length],
      // Riders board at every stop except the last one on the route.
      stopIndex: n % (route.stops.length - 1),
      status: riderStatusFor(seed.status, n),
    }));
    return {
      id: `dep-${i + 1}`,
      routeId: route.id,
      routeName: route.name,
      scheduledAt: at.toISOString(),
      seatCount: 12,
      seatsBooked: seed.booked,
      waitlistCount: seed.waitlist,
      status: seed.status,
      bookings,
    };
  });
}

function toDeparture({ bookings: _bookings, ...departure }: MockDeparture): Departure {
  return { ...departure };
}

export function createMockConsoleApi(today: Date = new Date()): ConsoleApi {
  const departures = seedDepartures(today);
  const tokenPrefix = "mock-token:";

  function authorize(token: string): void {
    const user = MOCK_USERS.find((u) => `${tokenPrefix}${u.id}` === token);
    if (!user) throw new UnauthorizedError("Session expired");
    if (!user.roles.includes(DISPATCHER_ROLE)) throw new ForbiddenError();
  }

  function find(id: string): MockDeparture {
    const departure = departures.find((d) => d.id === id);
    if (!departure) throw new NotFoundError("Departure not found");
    return departure;
  }

  return {
    async signIn(email, password) {
      const user = MOCK_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user || user.password !== password) throw new UnauthorizedError("Invalid email or password");
      const { password: _password, ...publicUser } = user;
      return { token: `${tokenPrefix}${user.id}`, user: publicUser };
    },
    async listDepartures(token) {
      authorize(token);
      return departures.map(toDeparture);
    },
    async getDeparture(token, id) {
      authorize(token);
      return toDeparture(find(id));
    },
    async cancelDeparture(token, id) {
      authorize(token);
      const departure = find(id);
      if (departure.status !== "Scheduled") {
        throw new ApiError("Only scheduled departures can be cancelled", 409);
      }
      const affected = departure.seatsBooked + departure.waitlistCount;
      departure.status = "Cancelled";
      departure.seatsBooked = 0;
      departure.waitlistCount = 0;
      departure.bookings = [];
      return { departureId: id, cancelledBookings: affected, ridersNotified: affected };
    },
    async getManifest(token, id) {
      authorize(token);
      const departure = find(id);
      const route = ROUTES.find((r) => r.id === departure.routeId)!;
      const stops: ManifestStop[] = route.stops.map((stopName, index) => ({
        stopId: `${route.id}-s${index + 1}`,
        stopName,
        sequence: index + 1,
        riders: departure.bookings
          .filter((b) => b.stopIndex === index)
          .map(({ bookingId, riderName, status }) => ({ bookingId, riderName, status })),
      }));
      const manifest: DepartureManifest = { departure: toDeparture(departure), stops };
      return manifest;
    },
  };
}
