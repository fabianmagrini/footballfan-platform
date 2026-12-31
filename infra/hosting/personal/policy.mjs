import { isDeepStrictEqual } from 'node:util';
import { runOrigin } from './proxy.mjs';
import { publicOrigin } from './access.mjs';

// Offline only. Build the expected policy from independently reviewed identifiers.
// Never infer these identifiers from the candidate configuration being checked.
export function expectedPolicy({ account, worker, project, number, gateway, application }) {
  if (
    ![account, worker, project, number].every((v) => typeof v === 'string') ||
    !/^[a-f0-9]{32}$/.test(account) ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(worker) ||
    !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project) ||
    !/^\d{6,20}$/.test(number) ||
    gateway === application ||
    ![gateway, application].every((url) =>
      runOrigin(url).endsWith('-' + number + '.australia-southeast1.run.app')
    )
  )
    throw Error('Review Personal identifiers');
  const identity = (name) => name + '@' + project + '.iam.gserviceaccount.com';
  const edge = identity('ff-worker-invoker');
  const runtime = identity('ff-gateway');
  const provider =
    'projects/' + number + '/locations/global/workloadIdentityPools/workers/providers/cloudflare';
  return {
    worker: {
      origin: publicOrigin,
      workers_dev: false,
      preview_urls: false,
      accessRequired: true,
      federated_credentials: [
        {
          binding: 'GATEWAY',
          provider: 'gcp',
          workload_identity_provider: provider,
          service_account: edge,
          target_url: gateway
        }
      ]
    },
    federation: {
      issuer: 'https://oidc.cloudflare.com/accounts/' + account + '/federated',
      audience: 'https://iam.googleapis.com/' + provider,
      subject: 'worker:' + worker,
      execution: 'deployed',
      serviceAccount: edge
    },
    gateway: {
      origin: gateway,
      iamRequired: true,
      invokers: [edge],
      runtime,
      egress: 'ALL_TRAFFIC',
      privateGoogleAccess: true
    },
    application: {
      origin: application,
      iamRequired: true,
      invokers: [runtime],
      ingress: 'INGRESS_TRAFFIC_INTERNAL_ONLY',
      api: 'http://127.0.0.1:3001'
    }
  };
}
export function verifyPolicy(reviewed, candidate) {
  if (!isDeepStrictEqual(expectedPolicy(reviewed), candidate))
    throw Error('Hold Personal traffic pending policy review');
}
