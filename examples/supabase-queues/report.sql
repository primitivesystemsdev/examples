-- Run the whole file in a fresh test database with PGMQ installed.
begin;
set local statement_timeout = '10s';

do $$
begin
  if to_regclass('pgmq.q_sales_report_demo') is not null
     or to_regclass('pgmq.a_sales_report_demo') is not null then
    raise exception 'Use a fresh database without the sales_report_demo queue';
  end if;
end $$;

select pgmq.create('sales_report_demo');
create schema report_demo;
create table report_demo.sales (batch text not null, cents integer not null);
insert into report_demo.sales values ('march', 125), ('march', 75), ('april', 40);
create table report_demo.results (
  request_id text primary key,
  batch text not null,
  total_cents bigint not null
);

-- The caller keeps r42. Only a reference to the closed batch enters the queue.
-- This temporary receipt stands in for the app's owner-scoped request record.
create temporary table demo_receipt on commit drop as
select 'alice'::text as owner_id, 'r42'::text as request_id, 'march'::text as batch, msg_id
from pgmq.send('sales_report_demo', '{"request_id":"r42","batch":"march"}') as sent(msg_id);

-- Only the trusted backend supplies the verified owner. Checking never claims work.
create function pg_temp.report_status(verified_owner text, saved_id text)
returns table (request_id text, batch text, state text, total_cents bigint)
language sql stable security invoker as $$
  select d.request_id, d.batch,
         case
           when r.request_id is not null then 'completed'
           when q.msg_id is null then 'unknown'
           when q.read_ct = 0 then 'queued'
           when q.vt > clock_timestamp() then 'leased'
           else 'visible_again'
         end, r.total_cents
  from pg_temp.demo_receipt d
  left join report_demo.results r on r.request_id = d.request_id and r.batch = d.batch
  left join pgmq.q_sales_report_demo q on q.msg_id = d.msg_id
  where d.owner_id = verified_owner and d.request_id = saved_id
$$;

savepoint queued;
select state, total_cents from pg_temp.report_status('alice', 'r42'); -- queued
select state, total_cents from pg_temp.report_status('bob', 'r42');   -- no rows

-- The worker takes a lease. Rewind it before trying either worker below.
do $$
begin
  if (select state from pg_temp.report_status('alice', 'r42')) is distinct from 'queued'
     or exists (select 1 from pg_temp.report_status('bob', 'r42')) then
    raise exception 'Expected only Alice to see a queued request';
  end if;
  perform 1 from pgmq.read('sales_report_demo', 60, 1);
  if (select state from pg_temp.report_status('alice', 'r42')) is distinct from 'leased' then
    raise exception 'Expected a lease';
  end if;
end $$;
rollback to queued;

-- A. SQL worker. Removing the message and storing the answer succeed together.
insert into report_demo.results (request_id, batch, total_cents)
select message->>'request_id', message->>'batch',
       (select sum(cents) from report_demo.sales where batch = message->>'batch')
from pgmq.pop('sales_report_demo');

-- A later request can look up the answer after the worker commits.
select state, total_cents from pg_temp.report_status('alice', 'r42'); -- completed | 200

do $$
begin
  if (select total_cents from pg_temp.report_status('alice', 'r42') where state = 'completed')
       is distinct from 200 or exists (select 1 from pg_temp.report_status('bob', 'r42')) then
    raise exception 'Expected the March total';
  end if;
end $$;

-- Undo the worker statement to try a different worker on the same message.
rollback to queued;

-- B. Simulate a slow worker losing its acknowledgement after saving a result.
do $$
declare
  first_read record;
  retry record;
begin
  -- Zero visibility timeout only for this immediate redelivery test.
  select * into strict first_read from pgmq.read('sales_report_demo', 0, 1);
  if (select state from pg_temp.report_status('alice', 'r42')) is distinct from 'visible_again' then
    raise exception 'Expected an expired lease without a saved answer';
  end if;
  -- Stand-in for a checked external answer. No network call.
  insert into report_demo.results values
    (first_read.message->>'request_id', first_read.message->>'batch', 200);

  if (select state from pg_temp.report_status('alice', 'r42')) is distinct from 'completed' then
    raise exception 'A saved answer takes precedence over a visible message';
  end if;

  -- The first worker stopped before archiving. Recover without repeating work.
  select * into strict retry from pgmq.read('sales_report_demo', 60, 1);
  if retry.msg_id <> first_read.msg_id or retry.read_ct <> 2 then
    raise exception 'Expected the same message twice';
  end if;
  if not exists (
    select 1 from report_demo.results
    where request_id = retry.message->>'request_id' and batch = retry.message->>'batch'
  ) then
    raise exception 'No saved result for this request and batch';
  end if;
  if pgmq.archive('sales_report_demo', retry.msg_id) is not true then
    raise exception 'Expected to archive the recovered message';
  end if;
end $$;

select request_id, batch, total_cents from pg_temp.report_status('alice', 'r42'); -- r42 | march | 200
rollback;
