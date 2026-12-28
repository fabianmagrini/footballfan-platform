import { createOTP } from '@better-auth/utils/otp';
import { base32 } from '@better-auth/utils/base32';
export const otp = (key) => createOTP(base32.decode(key)).totp();
