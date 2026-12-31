import { serve } from 'srvx/node';
import { gateway } from './gateway.mjs';

serve({ hostname: '0.0.0.0', port: Number(process.env.PORT ?? 8080), fetch: gateway(process.env) });
