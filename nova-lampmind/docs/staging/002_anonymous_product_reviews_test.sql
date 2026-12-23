begin;
insert into auth.users(id,email,raw_app_meta_data) values('30303030-1111-4444-8000-000000000001','review-test-founder@example.invalid','{"role":"admin"}');
insert into lm_programme_private.founder(user_id) values('30303030-1111-4444-8000-000000000001');
set local role anon;
do $$begin
 if has_function_privilege(current_user,'public.lm_product_review_submit(uuid,text,integer,text,text)','EXECUTE') then raise exception 'anon_submit_granted'; end if;
 begin perform 1 from lm_programme_private.product_reviews; raise exception 'anon_raw_read'; exception when insufficient_privilege then null; end;
 if (select review_count from public.lm_product_review_summary('synthetic-product'))<>0 then raise exception 'unexpected_public_review'; end if;
end$$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"30303030-1111-4444-8000-000000000001","role":"authenticated","aal":"aal1","app_metadata":{"role":"admin"}}',true);
do $$begin
 begin perform public.lm_product_review_set_catalog('synthetic-product',true); raise exception 'unauthorized_catalog'; exception when others then if SQLERRM<>'forbidden' then raise; end if; end;
end$$;
select set_config('request.jwt.claims','{"sub":"30303030-1111-4444-8000-000000000001","role":"authenticated","aal":"aal2","app_metadata":{"role":"admin"}}',true);
select public.lm_product_review_set_catalog('synthetic-product',true);
reset role;
set local role service_role;
do $$declare r uuid; r2 uuid; begin
 r:=public.lm_product_review_submit('30303030-1111-4444-8000-000000000011','synthetic-product',5,'Produto de teste',repeat('a',64));
 r2:=public.lm_product_review_submit('30303030-1111-4444-8000-000000000011','synthetic-product',5,'Produto de teste',repeat('a',64));
 if r<>r2 then raise exception 'not_idempotent'; end if;
 perform set_config('lm.test.review_id',r::text,true);
 begin perform public.lm_product_review_submit('30303030-1111-4444-8000-000000000012','synthetic-product',4,'Produto de teste',repeat('a',64)); raise exception 'rate_limit_failed'; exception when others then if SQLERRM<>'review_rate_limit' then raise; end if; end;
 begin perform public.lm_product_review_submit('30303030-1111-4444-8000-000000000013','synthetic-product',4,'https://example.invalid',repeat('b',64)); raise exception 'spam_filter_failed'; exception when others then if SQLERRM<>'invalid_review_comment' then raise; end if; end;
 begin perform public.lm_product_review_submit('30303030-1111-4444-8000-000000000014','unknown-product',4,'Produto de teste',repeat('b',64)); raise exception 'allowlist_failed'; exception when others then if SQLERRM<>'review_unavailable' then raise; end if; end;
end$$;
reset role;
set local role anon;
do $$begin
 if (select count(*) from public.lm_product_review_list('synthetic-product'))<>0 then raise exception 'pending_leaked'; end if;
end$$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"30303030-1111-4444-8000-000000000001","role":"authenticated","aal":"aal2","app_metadata":{"role":"admin"}}',true);
do $$begin
 if (select count(*) from public.lm_product_review_queue())<>1 then raise exception 'queue_failed'; end if;
 perform public.lm_product_review_moderate(current_setting('lm.test.review_id')::uuid,'approved');
end$$;
reset role;
set local role anon;
do $$begin
 if (select count(*) from public.lm_product_review_list('synthetic-product'))<>1 then raise exception 'approved_not_visible'; end if;
 if (select average_rating from public.lm_product_review_summary('synthetic-product'))<>5 then raise exception 'summary_failed'; end if;
end$$;
reset role;
set local role authenticated;
select public.lm_product_review_moderate(current_setting('lm.test.review_id')::uuid,'hidden');
reset role;
set local role anon;
do $$begin
 if (select review_count from public.lm_product_review_summary('synthetic-product'))<>0 then raise exception 'hidden_leaked'; end if;
end$$;
reset role;
select count(*)=2 as moderation_audit_verified from lm_programme_private.product_review_events;
rollback;