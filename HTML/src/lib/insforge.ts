import { createClient } from '@insforge/sdk';

const insforgeUrl = process.env.NEXT_PUBLIC_INSFORGE_URL;
const insforgeKey = process.env.NEXT_PUBLIC_INSFORGE_KEY || 'ik_b3689828c387d52f185b2c2b021d52ff';

export const insforge = createClient({
  baseUrl: insforgeUrl,
  apiKey: insforgeKey,
});
