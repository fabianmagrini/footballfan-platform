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
  const mfa = event.authentication?.methods?.some((method) => method.name === 'mfa') === true;
  if (
    event.user.email_verified !== true ||
    matches.length !== 1 ||
    (matches[0] !== 'contributor' && !mfa)
  ) {
    api.access.deny('FootballFan access requirements unmet');
    return;
  }
  api.accessToken.setCustomClaim('https://footballfan.com.au/identity', {
    role: matches[0],
    verified: true,
    mfa
  });
};
