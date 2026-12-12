-- A profile owner can edit their display name. Quota and admin fields are managed by the service role.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, display_name), update (display_name) on public.profiles to authenticated;
