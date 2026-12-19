import { randomUUID } from 'node:crypto';

export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: { checkin: string; checkout: string };
  additionalneeds?: string;
}

/**
 * Builds a booking with a unique firstname so assertions never depend on the
 * shared public instance being empty or on IDs created by other people.
 */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: `qa-${randomUUID().slice(0, 8)}`,
    lastname: 'Portfolio',
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

// Public demo credentials documented by restful-booker.
export const adminCredentials = { username: 'admin', password: 'password123' } as const;
