-- Offline qualification fixture. Install atomically as an isolated non-login owner.
create schema ff_monitor;
revoke all on schema ff_monitor from public;
create table ff_monitor.monitor_job(job text primary key);
create table ff_monitor.monitor_run(
 job text references ff_monitor.monitor_job,
 minute timestamptz not null,
 owner uuid not null,
 outcome text not null check(outcome in ('running','complete','failed','skipped','abandoned')),
 resolved timestamptz,
 primary key(job,minute),
 check((outcome='running')=(resolved is null))
);
create unique index single_owner on ff_monitor.monitor_run(job) where outcome='running';

create function ff_monitor.claim(j text, t timestamptz, token uuid) returns text
language plpgsql security definer set search_path=pg_catalog,ff_monitor,pg_temp as $$
declare prior text; busy boolean; stamp timestamptz;
begin
 perform 1 from monitor_job where job=j for update;
 if not found then return 'reject'; end if;
 stamp:=clock_timestamp();
 if t is null or t<>date_trunc('minute',t) or t>stamp or stamp-t>=interval '30 seconds' then return 'reject'; end if;
 select outcome into prior from monitor_run where job=j and minute=t;
 if found then return case when prior='complete' then 'acknowledge' else 'unconfirmed' end; end if;
 select exists(select from monitor_run where job=j and outcome='running') into busy;
 insert into monitor_run values(j,t,token,case when busy then 'skipped' else 'running' end,case when busy then stamp end);
 return case when busy then 'skip' else 'sample' end;
end $$;

create function ff_monitor.finish(j text,t timestamptz,token uuid,ok boolean) returns boolean
language plpgsql security definer set search_path=pg_catalog,ff_monitor,pg_temp as $$
begin
 perform 1 from monitor_job where job=j for update;
 update monitor_run set outcome=case when ok then 'complete' else 'failed' end,resolved=clock_timestamp()
 where job=j and minute=t and owner=token and outcome='running' and clock_timestamp()<t+interval '45 seconds';
 return found;
end $$;

-- Separate operator privilege. Only after independent confirmation of owner retirement.
create function ff_monitor.abandon(j text,t timestamptz,token uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog,ff_monitor,pg_temp as $$
begin
 perform 1 from monitor_job where job=j for update;
 update monitor_run set outcome='abandoned',resolved=clock_timestamp()
 where job=j and minute=t and owner=token and outcome='running' and clock_timestamp()>=t+interval '1 minute';
 return found;
end $$;

create function ff_monitor.prune(j text) returns bigint
language sql security definer set search_path=pg_catalog,ff_monitor,pg_temp as $$
 with victims as (
 select minute from monitor_run where job=j and resolved < statement_timestamp()-interval '24 hours'
 and minute < statement_timestamp()-interval '24 hours' order by minute limit 100
 ), removed as (
 delete from monitor_run where job=j and minute in(select minute from victims) and outcome<>'running' returning 1
 ) select count(*) from removed
$$;
revoke all on all functions in schema ff_monitor from public;
