// Public demo credentials published on https://www.saucedemo.com (practice site).
export const PASSWORD = 'secret_sauce';

export const users = {
  standard: { username: 'standard_user', password: PASSWORD },
  lockedOut: { username: 'locked_out_user', password: PASSWORD },
} as const;

export const checkoutInfo = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  postalCode: '1815',
} as const;
