-- =====================================================================
-- MIU Notes — Google OAuth admin promotion
--
-- When somebody signs in with Google, the account is created with
-- `is_admin = false` by the `handle_new_user` trigger. Promoting it needs
-- a write on `profiles`, and the RLS policy that allows that write is
-- itself guarded by `is_admin()` — so a first-time admin could never
-- promote themselves.
--
-- This function closes that gap. It is SECURITY DEFINER, so it can write
-- the flag, and it only ever promotes an address on the hard-coded
-- allowlist. A caller cannot pass in an arbitrary address: the list lives
-- inside the function, so the RPC cannot be used to grant admin rights to
-- anybody else.
--
-- It can only ever act on the calling user (`auth.uid()`), so it cannot
-- be used to promote a third party either.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Promote the calling user to admin, if their address is allowlisted.
--
-- Returns true when the caller is an administrator afterwards.
-- ---------------------------------------------------------------------
create or replace function public.promote_admin_if_allowlisted()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_email text;
  allowed boolean := false;
begin
  -- The address of the caller, taken from the verified JWT.
  select lower(coalesce(u.email, ''))
    into caller_email
    from auth.users u
   where u.id = auth.uid();

  -- The allowlist. This list is the single authority on who may administer
  -- the platform.
  allowed := caller_email in (
    'tauhidrana00@gmail.com',
    'mdjah90@gmail.com'
  );

  if not allowed then
    return false;
  end if;

  -- Make sure a profile row exists, then flag it as an admin.
  insert into public.profiles (id, email, full_name)
  values (
    auth.uid(),
    caller_email,
    coalesce(
      (select raw_user_meta_data ->> 'full_name' from auth.users where id = auth.uid()),
      (select raw_user_meta_data ->> 'name' from auth.users where id = auth.uid())
    )
  )
  on conflict (id) do update
    set is_admin = true,
        email = excluded.email;

  return true;
end;
$$;

revoke all on function public.promote_admin_if_allowlisted() from public;
grant execute on function public.promote_admin_if_allowlisted() to authenticated;

-- ---------------------------------------------------------------------
-- Remove admin rights from anybody who is not on the allowlist.
--
-- Run once after the migration. This demotes an account that was promoted
-- by hand before the allowlist existed.
-- ---------------------------------------------------------------------
update public.profiles
   set is_admin = false
 where lower(coalesce(email, '')) not in (
       'tauhidrana00@gmail.com',
       'mdjah90@gmail.com'
     )
   and is_admin = true;
