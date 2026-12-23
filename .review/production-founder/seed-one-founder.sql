-- Disposable mock Auth fixture: exactly one existing trusted founder before bootstrap.
INSERT INTO auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data)
VALUES ('00000000-0000-4840-8000-000000000001','authenticated','authenticated','founder-lab@example.invalid','{"role":"admin"}','{}');
