-- Run LAST, after creating both accounts by hand in Authentication > Users.
-- Replace the two emails with the ones you used.
insert into team_members (user_id, display_name, color)
select id, 'Ryan', '#B5F02A' from auth.users where email = 'RYAN_EMAIL_HERE'
on conflict (user_id) do nothing;

insert into team_members (user_id, display_name, color)
select id, 'Myles', '#F26D7D' from auth.users where email = 'MYLES_EMAIL_HERE'
on conflict (user_id) do nothing;
