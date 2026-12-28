create table factor_setup(
 user_id text primary key, digest text unique not null, approved_by text not null check(length(trim(approved_by))>0),
 expires_at timestamptz not null, parent_id text
);
create table factor_attempts(
 user_id text primary key, window_start timestamptz not null default now(), attempts int not null
);
