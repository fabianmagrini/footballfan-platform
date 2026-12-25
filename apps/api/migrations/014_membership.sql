create table profile_members (
 profile text not null check(profile in ('personal','beta','production')),
 subject_hash text not null check(subject_hash ~ '^[0-9a-f]{64}$'),
 approved_by text not null check(length(trim(approved_by))>0),
 approved_at timestamptz not null default now(),
 activated_at timestamptz,
 revoked_at timestamptz,
 primary key(profile,subject_hash)
);
create index occupied_seats on profile_members(profile) where revoked_at is null and activated_at is not null;
