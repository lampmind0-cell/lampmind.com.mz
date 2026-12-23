
create table lm_programme_private.product_review_catalog (
 product_id text primary key check (product_id ~ '^[a-z0-9][a-z0-9_-]{0,79}$'),
 enabled boolean not null default false
);
create table lm_programme_private.product_reviews (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null unique,
 product_id text not null references lm_programme_private.product_review_catalog(product_id),
 rating smallint not null check (rating between 1 and 5),
 comment text not null default '' check (char_length(comment)<=500),
 status text not null default 'pending' check (status in ('pending','approved','rejected','hidden')),
 created_at timestamptz not null default now(),
 moderated_at timestamptz
);
create table lm_programme_private.product_review_rate (
 day date not null,
 rate_key text not null check (rate_key ~ '^[0-9a-f]{64}$'),
 product_id text not null,
 request_id uuid not null unique,
 primary key(day,rate_key,product_id)
);
create table lm_programme_private.product_review_events (
 id bigint generated always as identity primary key,
 review_id uuid not null references lm_programme_private.product_reviews(id),
 founder_id uuid not null,
 old_status text not null,
 new_status text not null,
 created_at timestamptz not null default now()
);
create index product_review_listing_idx on lm_programme_private.product_reviews(product_id,status,created_at desc);
create index product_review_rate_idx on lm_programme_private.product_review_rate(day,rate_key);

alter table lm_programme_private.product_review_catalog enable row level security;
alter table lm_programme_private.product_reviews enable row level security;
alter table lm_programme_private.product_review_rate enable row level security;
alter table lm_programme_private.product_review_events enable row level security;
revoke all on lm_programme_private.product_review_catalog,lm_programme_private.product_reviews,lm_programme_private.product_review_rate,lm_programme_private.product_review_events from public,anon,authenticated,service_role;
create function public.lm_product_review_submit(p_request uuid,p_product text,p_rating integer,p_comment text,p_rate_key text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare v_day date:=(now() at time zone 'UTC')::date; v_comment text:=btrim(coalesce(p_comment,'')); v_id uuid; v_existing lm_programme_private.product_reviews%rowtype;
begin
 if p_request is null or p_product is null or p_product !~ '^[a-z0-9][a-z0-9_-]{0,79}$' or p_rating is null or p_rating not between 1 and 5 or p_rate_key is null or p_rate_key !~ '^[0-9a-f]{64}$' then raise exception 'invalid_review'; end if;
 if char_length(v_comment)>500 or (v_comment<>'' and char_length(v_comment)<5) or v_comment ~* '(<|>|https?://|www\.|@|[0-9][ +().-]*[0-9][ +().-]*[0-9][ +().-]*[0-9][ +().-]*[0-9][ +().-]*[0-9][ +().-]*[0-9])' then raise exception 'invalid_review_comment'; end if;
 if not exists(select 1 from lm_programme_private.product_review_catalog where product_id=p_product and enabled) then raise exception 'review_unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended('review-request:'||p_request::text,0));
 perform pg_advisory_xact_lock(hashtextextended('review-rate:'||v_day::text||p_rate_key,0));
 select * into v_existing from lm_programme_private.product_reviews where request_id=p_request;
 if found then
   if v_existing.product_id=p_product and v_existing.rating=p_rating and v_existing.comment=v_comment and exists(select 1 from lm_programme_private.product_review_rate where request_id=p_request and rate_key=p_rate_key and day=v_day) then return v_existing.id; end if;
   raise exception 'request_conflict';
 end if;
 if (select count(*) from lm_programme_private.product_review_rate where day=v_day and rate_key=p_rate_key)>=8 or exists(select 1 from lm_programme_private.product_review_rate where day=v_day and rate_key=p_rate_key and product_id=p_product) then raise exception 'review_rate_limit'; end if;
 insert into lm_programme_private.product_reviews(request_id,product_id,rating,comment) values(p_request,p_product,p_rating,v_comment) returning id into v_id;
 insert into lm_programme_private.product_review_rate(day,rate_key,product_id,request_id) values(v_day,p_rate_key,p_product,p_request);
 return v_id;
end $$;
create function public.lm_product_review_list(p_product text,p_limit integer default 20,p_offset integer default 0)
returns table(id uuid,rating smallint,comment text,created_at timestamptz)
language sql stable security definer set search_path=pg_catalog as $$
 select r.id,r.rating,r.comment,r.created_at from lm_programme_private.product_reviews r join lm_programme_private.product_review_catalog c using(product_id)
 where r.product_id=p_product and r.status='approved' and c.enabled
 order by r.created_at desc,r.id limit least(greatest(coalesce(p_limit,20),1),50) offset least(greatest(coalesce(p_offset,0),0),1000);
$$;
create function public.lm_product_review_summary(p_product text)
returns table(review_count bigint,average_rating numeric)
language sql stable security definer set search_path=pg_catalog as $$
 select count(*),round(avg(r.rating)::numeric,2) from lm_programme_private.product_reviews r join lm_programme_private.product_review_catalog c using(product_id)
 where r.product_id=p_product and r.status='approved' and c.enabled;
$$;
create function public.lm_product_review_set_catalog(p_product text,p_enabled boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
 if not public.lm_programme_is_founder() then raise exception 'forbidden'; end if;
 if p_product is null or p_enabled is null then raise exception 'invalid_product'; end if;
 insert into lm_programme_private.product_review_catalog(product_id,enabled) values(p_product,p_enabled) on conflict(product_id) do update set enabled=excluded.enabled;
end $$;
create function public.lm_product_review_queue(p_limit int default 50)
returns table(id uuid,product_id text,rating smallint,comment text,status text,created_at timestamptz)
language plpgsql stable security definer set search_path=pg_catalog as $$
begin
 if not public.lm_programme_is_founder() then raise exception 'forbidden'; end if;
 return query select r.id,r.product_id,r.rating,r.comment,r.status,r.created_at from lm_programme_private.product_reviews r where r.status='pending' order by r.created_at,r.id limit least(greatest(coalesce(p_limit,50),1),100);
end $$;
create function public.lm_product_review_moderate(p_id uuid,p_new_status text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare v_status text;
begin
 if not public.lm_programme_is_founder() then raise exception 'forbidden'; end if;
 select status into v_status from lm_programme_private.product_reviews where id=p_id for update;
 if not found or p_new_status is null or not ((v_status='pending' and p_new_status in ('approved','rejected')) or (v_status='approved' and p_new_status='hidden')) then raise exception 'invalid_transition'; end if;
 update lm_programme_private.product_reviews set status=p_new_status,moderated_at=now() where id=p_id;
 insert into lm_programme_private.product_review_events(review_id,founder_id,old_status,new_status) values(p_id,auth.uid(),v_status,p_new_status);
end $$;
create function public.lm_product_review_prune_rate()
returns bigint language plpgsql security definer set search_path=pg_catalog as $$
declare n bigint;
begin
 delete from lm_programme_private.product_review_rate where day < (now() at time zone 'UTC')::date-2;
 get diagnostics n=row_count; return n;
end $$;
revoke all on function public.lm_product_review_submit(uuid,text,integer,text,text),public.lm_product_review_list(text,integer,integer),public.lm_product_review_summary(text),public.lm_product_review_set_catalog(text,boolean),public.lm_product_review_queue(integer),public.lm_product_review_moderate(uuid,text),public.lm_product_review_prune_rate() from public,anon,authenticated,service_role;
grant execute on function public.lm_product_review_submit(uuid,text,integer,text,text),public.lm_product_review_prune_rate() to service_role;
grant execute on function public.lm_product_review_list(text,integer,integer),public.lm_product_review_summary(text) to anon,authenticated;
grant execute on function public.lm_product_review_set_catalog(text,boolean),public.lm_product_review_queue(integer),public.lm_product_review_moderate(uuid,text) to authenticated;
