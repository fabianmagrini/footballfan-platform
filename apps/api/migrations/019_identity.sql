-- Application-side links never derive ownership from an email.
create table actor_links (
 profile text not null check(profile in ('personal','beta','production')),
 user_id text not null, issuer text not null, subject text not null,
 suspended_at timestamptz,
 primary key(profile,user_id), unique(profile,issuer,subject)
);
create table identity_invites (
 digest text primary key check(digest ~ '^[a-f0-9]{64}$'),
 recipient text not null, profile text not null,
 account_id uuid not null unique, expires_at timestamptz not null,
 revoked_at timestamptz, redeemed_at timestamptz,
 approved_by text not null check(length(trim(approved_by))>0)
);
create table factor_uses (
 user_id text not null, proof text not null, used_at timestamptz not null default now(),
 primary key(user_id,proof)
);
alter table browser_sessions add column parent_id text;
create index browser_parent on browser_sessions(parent_id);
-- Each application schema owns a distinct identity namespace, including test fixtures.
do $$
declare
 original text := current_setting('search_path');
 target text := case current_schema() when 'public' then 'ff_identity' else current_schema() || '_identity' end;
begin
 if length(target)>63 then raise exception 'Identity schema too long'; end if;
 execute format('create schema %I',target);
 perform set_config('search_path',quote_ident(target),true);
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null, "twoFactorEnabled" boolean);

create table "session" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);

create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null);

create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table "twoFactor" ("id" text not null primary key, "secret" text not null, "backupCodes" text not null, "userId" text not null references "user" ("id") on delete cascade, "verified" boolean, "failedVerificationCount" integer, "lockedUntil" timestamptz);

create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");

create index "twoFactor_secret_idx" on "twoFactor" ("secret");

create index "twoFactor_userId_idx" on "twoFactor" ("userId");

create unique index google_account_identity on "account"("providerId","accountId");
create unique index factor_owner on "twoFactor"("userId");
perform set_config('search_path',original,true);
end $$;
