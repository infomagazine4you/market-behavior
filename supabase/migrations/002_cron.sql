create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('refresh-market','*/15 * * * *',
  $$select net.http_post(url:='https://whselxzveucchlqnelfa.supabase.co/functions/v1/refresh', timeout_milliseconds:=150000)$$);
