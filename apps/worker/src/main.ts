import { loadRuntimeConfig } from '@footballfan/config';

const config = loadRuntimeConfig(process.env);
console.log(
  JSON.stringify({
    service: 'worker',
    event: 'ready',
    automatedPublication: config.AUTOMATED_PUBLICATION_ENABLED
  })
);
