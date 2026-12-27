// Auth0 post-login Action. Deploy only after separate tenant approval.
exports.onExecutePostLogin = async (event, api) => {
  const allowed = {
    'footballfan-community': ['contributor', 'moderator'],
    'footballfan-editorial': ['editor', 'administrator']
  };
  const audience = event.resource_server?.identifier;
  if (!Object.hasOwn(allowed, audience)) return;
  const roles = Array.isArray(event.authorization?.roles) ? event.authorization.roles : [];
  const matches = allowed[audience].filter((role) => roles.includes(role));
  const now = Math.floor(Date.now() / 1000);
  const methods = Array.isArray(event.authentication?.methods) ? event.authentication.methods : [];
  const latest = methods.reduce((previous, method) => {
    if (method?.name !== 'mfa' || typeof method.timestamp !== 'string') return previous;
    const time = Math.floor(Date.parse(method.timestamp) / 1000);
    return time <= now && time > previous ? time : previous;
  }, 0);
  const mfa = latest > now - 900;
  if (
    event.user.email_verified !== true ||
    matches.length !== 1 ||
    (matches[0] !== 'contributor' && !mfa)
  ) {
    api.access.deny('FootballFan access requirements unmet');
    return;
  }
  if (matches[0] !== 'contributor')
    api.accessToken.setCustomClaim('https://footballfan.com.au/mfa_at', latest);
  api.accessToken.setCustomClaim('https://footballfan.com.au/identity', {
    role: matches[0],
    verified: true,
    mfa
  });
};
