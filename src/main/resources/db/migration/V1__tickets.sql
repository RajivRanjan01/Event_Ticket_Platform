create table events (
    id uuid primary key, organiser_id uuid not null,
    name varchar(255) not null, venue varchar(255) not null,
    starts_at timestamp not null, end_date timestamp not null,
    sales_start timestamp, sales_end timestamp,
    status varchar(32) not null,
    created_at timestamp not null, updated_at timestamp not null,
    check (starts_at < end_date)
);
create index published on events(status, starts_at);
create index owned on events(organiser_id);

create table ticket_types (
    id uuid primary key, event_id uuid not null references events,
    name varchar(255) not null, price numeric(12,2) not null check(price >= 0),
    capacity integer not null check(capacity >= 0),
    sold integer not null check(sold between 0 and capacity),
    created_at timestamp not null, updated_at timestamp not null
);
create index event_types on ticket_types(event_id);

create table tickets (
    id uuid primary key, ticket_type_id uuid not null references ticket_types,
    purchaser_id uuid not null, request_key varchar(128) not null,
    validation_code uuid unique not null, price numeric(12,2) not null,
    checked_at timestamp, checked_by uuid, status varchar(32) not null,
    created_at timestamp not null, updated_at timestamp not null,
    unique(purchaser_id, request_key)
);
create index issued on tickets(ticket_type_id);
