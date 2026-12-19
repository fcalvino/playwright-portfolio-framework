import { test as base, expect } from '@playwright/test';
import { BookingClient } from '../clients/BookingClient';
import { buildBooking, type Booking } from '../test-data/booking';

interface TestFixtures {
  bookingApi: BookingClient;
  /** A booking created for this test only; deleted on teardown. */
  createdBooking: { id: number; data: Booking };
}

interface WorkerFixtures {
  /** Admin token, requested once per worker. */
  token: string;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  token: [
    async ({ playwright }, use, workerInfo) => {
      const baseURL = workerInfo.project.use.baseURL;
      const context = await playwright.request.newContext({ baseURL });
      const client = new BookingClient(context);
      const response = await client.createToken();
      expect(response.status()).toBe(200);
      const { token } = (await response.json()) as { token: string };
      expect(token).toBeTruthy();
      await use(token);
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  bookingApi: async ({ request }, use) => use(new BookingClient(request)),

  createdBooking: async ({ bookingApi, token }, use) => {
    const data = buildBooking();
    const response = await bookingApi.create(data);
    expect(response.status()).toBe(200);
    const { bookingid } = (await response.json()) as { bookingid: number };
    await use({ id: bookingid, data });
    // Teardown: tolerate bookings the test already deleted.
    await bookingApi.delete(bookingid, token);
  },
});

export { expect };
