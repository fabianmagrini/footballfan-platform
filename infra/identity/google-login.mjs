// Dedicated, ephemeral Firebase Auth instance for the requested project.
export async function googleLogin(sdk, auth, project, code, exchange) {
  if (!project || auth.app.options.projectId !== project || auth.tenantId || auth.currentUser)
    throw Error('Unexpected Firebase context');
  await sdk.setPersistence(auth, sdk.inMemoryPersistence);
  try {
    let result;
    try {
      result = await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
    } catch (error) {
      if (error?.code !== 'auth/multi-factor-auth-required') throw error;
      const resolver = sdk.getMultiFactorResolver(auth, error);
      const hint = resolver.hints.find((h) => h.factorId === 'totp');
      if (!hint) throw Error('TOTP required');
      const otp = await code();
      if (typeof otp !== 'string' || !/^\d{6}$/.test(otp)) throw Error('Invalid code');
      result = await resolver.resolveSignIn(
        sdk.TotpMultiFactorGenerator.assertionForSignIn(hint.uid, otp)
      );
    }
    return await exchange(await result.user.getIdToken());
  } finally {
    await sdk.signOut(auth);
  }
}
