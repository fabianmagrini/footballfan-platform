create table transactional_mail (
 request_id uuid primary key,
 recipient_hash text not null check(length(recipient_hash)=64),
 provider_id uuid unique,
 event text not null default 'pending',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table mail_suppression (
 recipient_hash text primary key check(length(recipient_hash)=64),
 reason text not null check(reason in ('bounced','complained','suppressed','manual')),
 created_at timestamptz not null default now()
);
