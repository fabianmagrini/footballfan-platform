import { Admission, invite } from '../../dist/auth/admission.js';
import { ForbiddenException } from '@nestjs/common';
export const roles = ['reader', 'contributor', 'moderator', 'editor', 'administrator'];
export function account(role) {
  if (!roles.includes(role)) throw new ForbiddenException();
  return { email: role + '@demo.invalid', name: role, id: 'local-' + role, emailVerified: true };
}
export class DemoAdmission extends Admission {
  constructor(db) {
    super(db, 'personal');
  }
  async invitation(role) {
    const { email } = account(role);
    const [existing] = await this.db`select id from ff_identity."user" where email=${email}`;
    if (existing) return null;
    return invite(this.db, this.profile, email, 'local-demo');
  }
  async redeem(key, email, user) {
    const selected = roles.find((r) => account(r).email === email);
    if (!selected) throw new ForbiddenException();
    await super.redeem(key, email, user);
    if (['moderator', 'editor', 'administrator'].includes(selected)) {
      const { hash } = await this.actor(user);
      await this
        .db`insert into identity_grants(profile,subject_hash,role,approved_by) values('personal',${hash},${selected},'local-demo')`;
    }
  }
  async role(user, area) {
    const [row] = await this
      .db`select email from ff_identity."user" where id=${user} and "emailVerified"`;
    const role = roles.find((r) => account(r).email === row?.email);
    if (!role || (role === 'reader' && area !== 'reader')) throw new ForbiddenException();
    return super.role(user, area);
  }
}
