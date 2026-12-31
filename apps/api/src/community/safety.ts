import { memberWrite } from './receipt.js';
import type postgres from 'postgres';
import { ForbiddenException, ConflictException } from '@nestjs/common';
export async function writable(tx: postgres.TransactionSql, actor: string) {
  await tx`select pg_advisory_xact_lock(hashtextextended(${actor},1))`;
  if (
    (
      await tx`select from sanctions s where subject=${actor} and until_at>now() and not exists(select from appeal_results a where a.id=s.id and a.lift)`
    ).length
  )
    throw new ForbiddenException();
}
function saved(rows: readonly unknown[]) {
  if (!rows.length) throw new ConflictException();
  return { saved: true };
}
export class Safety {
  constructor(private db: postgres.Sql) {}
  async boundary(actor: string, id: string, mode: string, key: string) {
    return memberWrite(this.db, actor, key, ['boundary', id, mode], async (tx) => {
      if (mode === 'clear')
        return saved(
          await tx`delete from boundaries where viewer=${actor} and subject=(select user_id from comments where id=${id}) returning mode`
        );
      return saved(
        await tx`insert into boundaries select ${actor},user_id,${mode} from comments where id=${id} and not hidden and user_id<>${actor} on conflict(viewer,subject) do update set mode=excluded.mode returning mode`
      );
    });
  }
  async sanction(actor: string, id: string, hours: number, reason: string, key: string) {
    return memberWrite(this.db, actor, key, ['sanction', id, hours, reason], async (tx) => {
      return saved(
        await tx`insert into sanctions(report_id,subject,staff,reason,until_at)
 select r.id,c.user_id,${actor},${reason},case when ${hours}::int>0 then now()+make_interval(hours=>${hours}::int) end from reports r join comments c on c.id=r.comment_id where r.id=${id} and not r.resolved and c.user_id<>${actor} and c.user_id not like 'closed:%' on conflict do nothing returning id`
      );
    });
  }
  list(actor: string, queue = false) {
    return this
      .db`select s.id,s.reason,s.until_at as until,a.detail,d.lift,d.reason decision from sanctions s left join appeals a using(id) left join appeal_results d using(id) where ${queue ? this.db`a.id is not null and d.id is null and s.subject<>${actor}` : this.db`subject=${actor}`} order by s.issued desc`;
  }
  async appeal(actor: string, id: string, detail: string, key: string) {
    return memberWrite(this.db, actor, key, ['appeal', id, detail], async (tx) => {
      return saved(
        await tx`insert into appeals(id,detail) select id,${detail} from sanctions where id=${id} and subject=${actor} on conflict do nothing returning id`
      );
    });
  }
  async resolve(actor: string, id: string, lift: boolean, reason: string, key: string) {
    return memberWrite(this.db, actor, key, ['resolve', id, lift, reason], async (tx) => {
      return saved(
        await tx`insert into appeal_results(id,staff,lift,reason) select id,${actor},${lift},${reason} from sanctions join appeals using(id) where id=${id} and subject<>${actor} on conflict do nothing returning id`
      );
    });
  }
}
