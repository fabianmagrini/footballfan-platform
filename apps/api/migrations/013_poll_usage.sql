create table poll_usage(day date primary key, used integer not null check(used>0));
