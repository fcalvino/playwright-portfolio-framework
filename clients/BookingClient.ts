import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Booking } from '../test-data/booking';
import { adminCredentials } from '../test-data/booking';

/** Thin typed wrapper over restful-booker; assertions stay in the tests. */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  private authHeaders(token?: string): Record<string, string> {
    return token ? { Cookie: `token=${token}` } : {};
  }

  async createToken(credentials: { username: string; password: string } = adminCredentials): Promise<APIResponse> {
    return this.request.post('/auth', { data: credentials });
  }

  async create(booking: Booking): Promise<APIResponse> {
    return this.request.post('/booking', { data: booking });
  }

  async get(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  async list(filters: Record<string, string> = {}): Promise<APIResponse> {
    return this.request.get('/booking', { params: filters });
  }

  async update(id: number, booking: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data: booking, headers: this.authHeaders(token) });
  }

  async patch(id: number, partial: Partial<Booking>, token?: string): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data: partial, headers: this.authHeaders(token) });
  }

  async delete(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: this.authHeaders(token) });
  }
}
