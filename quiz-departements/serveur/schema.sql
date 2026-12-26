-- Jeu en ligne de Quiz France (Supabase / Postgres).
-- Les tables sont fermées : la clé publique du site ne peut qu'appeler les fonctions ef_* ci-dessous.
-- Les erreurs prévues reviennent en {"erreur": "..."} et non en exception, sinon le compteur d'essais serait annulé.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists prive;
revoke all on schema prive from public;

create table prive.joueurs(
 id uuid primary key default gen_random_uuid(), nom text not null, cle text not null unique,
 mdp text not null, secours text not null,
 xp int not null default 0, record int not null default 0, flamme int not null default 0, flamme_jour int not null default 0,
 acquis int not null default 0, donnees jsonb, rev int not null default 0, cree timestamptz not null default now());
create table prive.jetons(hash bytea primary key, joueur uuid not null references prive.joueurs on delete cascade, vu timestamptz not null default now());
create table prive.essais(cle text not null, quand timestamptz not null default now());
create index on prive.essais(cle, quand);
create table prive.amis(de uuid not null references prive.joueurs on delete cascade, a uuid not null references prive.joueurs on delete cascade,
 ok boolean not null default false, cree timestamptz not null default now(), primary key(de, a), check(de <> a));
create index on prive.amis(a);
create table prive.duels(id uuid primary key default gen_random_uuid(), de uuid not null references prive.joueurs on delete cascade,
 a uuid not null references prive.joueurs on delete cascade, questions jsonb not null,
 r_de text, ms_de int, r_a text, ms_a int, cree timestamptz not null default now());
create index on prive.duels(de, cree); create index on prive.duels(a, cree);
create table prive.jours(joueur uuid not null references prive.joueurs on delete cascade, jour int not null, r text not null, primary key(joueur, jour));
create table prive.fil(id bigint generated always as identity primary key, joueur uuid not null references prive.joueurs on delete cascade,
 type text not null, valeur text not null, cree timestamptz not null default now());
create index on prive.fil(joueur, cree);
create table prive.bravos(fil bigint not null references prive.fil on delete cascade, joueur uuid not null references prive.joueurs on delete cascade, primary key(fil, joueur));

create function prive.err(t text) returns json language sql immutable as $$ select json_build_object('erreur', t) $$;
create function prive.ip() returns text language sql stable as $$
 select coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), '?') from (select nullif(current_setting('request.headers', true), '')::json h) x $$;
-- Vrai si la limite est dépassée ; sinon compte l'essai
create function prive.trop(c text, n int, duree interval) returns boolean language plpgsql as $$
begin
 delete from prive.essais where quand < now() - interval '1 day';
 if (select count(*) from prive.essais where cle = c and quand > now() - duree) >= n then return true; end if;
 insert into prive.essais(cle) values(c); return false;
end $$;
create function prive.qui(jeton text) returns uuid language sql as $$
 update prive.jetons set vu = now() where hash = extensions.digest(jeton, 'sha256') returning joueur $$;
create function prive.ouvre(j uuid) returns json language plpgsql as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
 insert into prive.jetons(hash, joueur) values(extensions.digest(t, 'sha256'), j);
 return (select json_build_object('jeton', t, 'id', id, 'nom', nom, 'donnees', donnees, 'rev', rev) from prive.joueurs where id = j);
end $$;
create function prive.code() returns text language sql volatile as $$
 select upper(substr(h,1,4)||'-'||substr(h,5,4)||'-'||substr(h,9,4)) from (select encode(extensions.gen_random_bytes(6), 'hex') h) x $$;
create function prive.amis_de(j uuid) returns setof uuid language sql stable as $$
 select case when de = j then a else de end from prive.amis where ok and j in (de, a) $$;
create function prive.mdp_ok(m text) returns boolean language sql immutable as $$ select m is not null and length(m) >= 6 and octet_length(m) <= 72 $$;

create function public.ef_inscrire(nom text, mdp text) returns json language plpgsql security definer set search_path = '' as $$
declare n text := btrim(nom); j uuid; c text := prive.code(); r json;
begin
 if n is null or n !~ '^[A-Za-z0-9À-ÖØ-öø-ÿ_.-]{3,16}$' then return prive.err('Pseudo : 3 à 16 lettres ou chiffres, sans espace.'); end if;
 if not prive.mdp_ok(mdp) then return prive.err('Mot de passe : 6 caractères minimum.'); end if;
 if prive.trop('inscrit:'||prive.ip(), 10, '1 hour') then return prive.err('Trop de comptes créés ici. Réessaie dans une heure.'); end if;
 insert into prive.joueurs(nom, cle, mdp, secours)
  values(n, lower(n), extensions.crypt(mdp, extensions.gen_salt('bf', 9)), extensions.crypt(c, extensions.gen_salt('bf', 9)))
  on conflict(cle) do nothing returning id into j;
 if j is null then return prive.err('Ce pseudo est déjà pris.'); end if;
 r := prive.ouvre(j); return (r::jsonb || jsonb_build_object('secours', c))::json;
end $$;

create function public.ef_connecter(nom text, mdp text) returns json language plpgsql security definer set search_path = '' as $$
declare j prive.joueurs; k text := lower(btrim(coalesce(nom, '')));
begin
 if prive.trop('ip:'||prive.ip(), 40, '15 minutes') or prive.trop('nom:'||left(k, 40), 10, '15 minutes') then return prive.err('Trop d''essais. Réessaie dans 15 minutes.'); end if;
 select * into j from prive.joueurs where cle = k;
 if j.id is null or j.mdp <> extensions.crypt(coalesce(mdp, ''), j.mdp) then return prive.err('Pseudo ou mot de passe incorrect.'); end if;
 delete from prive.essais where cle = 'nom:'||left(k, 40);
 return prive.ouvre(j.id);
end $$;

create function public.ef_recuperer(nom text, code text, mdp text) returns json language plpgsql security definer set search_path = '' as $$
declare j prive.joueurs; k text := lower(btrim(coalesce(nom, ''))); c text := prive.code(); r json;
begin
 if not prive.mdp_ok(mdp) then return prive.err('Mot de passe : 6 caractères minimum.'); end if;
 if prive.trop('ip:'||prive.ip(), 40, '15 minutes') or prive.trop('sec:'||left(k, 40), 10, '1 hour') then return prive.err('Trop d''essais. Réessaie plus tard.'); end if;
 select * into j from prive.joueurs where cle = k;
 if j.id is null or j.secours <> extensions.crypt(upper(btrim(coalesce(code, ''))), j.secours) then return prive.err('Pseudo ou code de secours incorrect.'); end if;
 update prive.joueurs set mdp = extensions.crypt(ef_recuperer.mdp, extensions.gen_salt('bf', 9)), secours = extensions.crypt(c, extensions.gen_salt('bf', 9)) where id = j.id;
 delete from prive.jetons where joueur = j.id;
 r := prive.ouvre(j.id); return (r::jsonb || jsonb_build_object('secours', c))::json;
end $$;

create function public.ef_deconnecter(jeton text) returns json language sql security definer set search_path = '' as $$
 with d as (delete from prive.jetons where hash = extensions.digest(jeton, 'sha256')) select '{}'::json $$;

create function public.ef_supprimer(jeton text, mdp text) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton);
begin
 if j is null then return prive.err('deconnecte'); end if;
 if prive.trop('suppr:'||j, 10, '15 minutes') then return prive.err('Trop d''essais. Réessaie dans 15 minutes.'); end if;
 delete from prive.joueurs p where p.id = j and p.mdp = extensions.crypt(coalesce(ef_supprimer.mdp, ''), p.mdp);
 if not found then return prive.err('Mot de passe incorrect.'); end if;
 return '{}'::json;
end $$;

-- Progrès : rev évite qu'un appareil en retard écrase les données plus récentes
create function public.ef_pousser(jeton text, donnees jsonb, rev int, stats json) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton); p prive.joueurs;
begin
 if j is null then return prive.err('deconnecte'); end if;
 if donnees is null or jsonb_typeof(donnees) <> 'object' or octet_length(donnees::text) > 200000 then return prive.err('Données refusées.'); end if;
 select * into p from prive.joueurs where id = j for update;
 if p.rev <> coalesce(ef_pousser.rev, -1) then return json_build_object('conflit', true, 'donnees', p.donnees, 'rev', p.rev); end if;
 update prive.joueurs q set donnees = ef_pousser.donnees, rev = q.rev + 1,
  xp = least(greatest(coalesce((stats->>'xp')::numeric, 0), 0), 100000000)::int, record = least(greatest(coalesce((stats->>'record')::numeric, 0), 0), 100000)::int,
  flamme = least(greatest(coalesce((stats->>'flamme')::numeric, 0), 0), 100000)::int, flamme_jour = least(greatest(coalesce((stats->>'flamme_jour')::numeric, 0), 0), 1000000)::int,
  acquis = least(greatest(coalesce((stats->>'acquis')::numeric, 0), 0), 101)::int where q.id = j;
 return json_build_object('rev', p.rev + 1);
end $$;

create function public.ef_etat(jeton text, jour int) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton);
begin
 if j is null then return prive.err('deconnecte'); end if;
 return (select json_build_object(
  'id', j, 'nom', (select p.nom from prive.joueurs p where p.id = j),
  'classement', (select json_agg(json_build_object('id', p.id, 'nom', p.nom, 'xp', p.xp, 'record', p.record, 'flamme', p.flamme, 'flamme_jour', p.flamme_jour, 'acquis', p.acquis, 'defi', d.r))
    from prive.joueurs p left join prive.jours d on d.joueur = p.id and d.jour = ef_etat.jour where p.id = j or p.id in (select prive.amis_de(j))),
  'recues', (select coalesce(json_agg(json_build_object('id', p.id, 'nom', p.nom)), '[]') from prive.amis x join prive.joueurs p on p.id = x.de where x.a = j and not x.ok),
  'envoyees', (select coalesce(json_agg(json_build_object('id', p.id, 'nom', p.nom)), '[]') from prive.amis x join prive.joueurs p on p.id = x.a where x.de = j and not x.ok),
  'duels', (select coalesce(json_agg(u), '[]') from (select json_build_object('id', d.id, 'nom', p.nom, 'ami', p.id, 'recu', d.a = j, 'questions', case when (case when d.de = j then d.r_de else d.r_a end) is null then d.questions end,
     'moi', case when d.de = j then d.r_de else d.r_a end, 'moi_ms', case when d.de = j then d.ms_de else d.ms_a end,
     'lui', case when d.de = j then d.r_a else d.r_de end, 'lui_ms', case when d.de = j then d.ms_a else d.ms_de end, 'cree', d.cree) u
    from prive.duels d join prive.joueurs p on p.id = case when d.de = j then d.a else d.de end where j in (d.de, d.a) and d.cree > now() - interval '30 days'
     and (d.de = j or d.r_de is not null) order by d.cree desc limit 30) z),
  'fil', (select coalesce(json_agg(u), '[]') from (select json_build_object('id', f.id, 'nom', p.nom, 'moi', f.joueur = j, 'type', f.type, 'valeur', f.valeur, 'cree', f.cree,
     'bravos', (select count(*) from prive.bravos b where b.fil = f.id), 'fait', exists(select 1 from prive.bravos b where b.fil = f.id and b.joueur = j)) u
    from prive.fil f join prive.joueurs p on p.id = f.joueur where (f.joueur = j or f.joueur in (select prive.amis_de(j))) order by f.id desc limit 20) z)));
end $$;

create function public.ef_ami(jeton text, nom text) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton); x prive.joueurs;
begin
 if j is null then return prive.err('deconnecte'); end if;
 if prive.trop('ami:'||j, 40, '1 hour') then return prive.err('Trop de demandes. Réessaie plus tard.'); end if;
 select * into x from prive.joueurs p where p.cle = lower(btrim(coalesce(ef_ami.nom, '')));
 if x.id is null then return prive.err('Aucun joueur avec ce pseudo.'); end if;
 if x.id = j then return prive.err('C''est ton propre pseudo.'); end if;
 if x.id in (select prive.amis_de(j)) then return prive.err('Vous êtes déjà amis.'); end if;
 update prive.amis set ok = true where de = x.id and a = j;
 if found then return json_build_object('ami', true, 'nom', x.nom); end if;
 insert into prive.amis(de, a) values(j, x.id) on conflict do nothing;
 return json_build_object('ami', false, 'nom', x.nom);
end $$;

create function public.ef_repondre(jeton text, ami uuid, oui boolean) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton);
begin
 if j is null then return prive.err('deconnecte'); end if;
 if oui then update prive.amis set ok = true where de = ami and a = j;
 else delete from prive.amis where (de = ami and a = j) or (de = j and a = ami); end if;
 return '{}'::json;
end $$;

create function public.ef_duel(jeton text, ami uuid, questions jsonb) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton); d uuid;
begin
 if j is null then return prive.err('deconnecte'); end if;
 if ami is null or ami not in (select prive.amis_de(j)) then return prive.err('Vous n''êtes plus amis.'); end if;
 if questions is null or jsonb_typeof(questions) <> 'array' or jsonb_array_length(questions) <> 10 or octet_length(questions::text) > 4000 then return prive.err('Défi refusé.'); end if;
 if prive.trop('duel:'||j, 60, '1 hour') then return prive.err('Trop de défis. Réessaie plus tard.'); end if;
 insert into prive.duels(de, a, questions) values(j, ami, questions) returning id into d;
 return json_build_object('id', d);
end $$;

create function public.ef_finir(jeton text, duel uuid, r text, ms int) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton); d prive.duels; t int := least(greatest(coalesce(ms, 0), 0), 3600000);
begin
 if j is null then return prive.err('deconnecte'); end if;
 if r is null or r !~ '^[01]{10}$' then return prive.err('Score refusé.'); end if;
 update prive.duels set r_de = r, ms_de = t where id = duel and de = j and r_de is null;
 update prive.duels set r_a = r, ms_a = t where id = duel and a = j and r_a is null;
 select * into d from prive.duels where id = duel and j in (de, a);
 if d.id is null then return prive.err('Ce défi n''existe plus.'); end if;
 return case when d.de = j then json_build_object('moi', d.r_de, 'moi_ms', d.ms_de, 'lui', d.r_a, 'lui_ms', d.ms_a)
  else json_build_object('moi', d.r_a, 'moi_ms', d.ms_a, 'lui', d.r_de, 'lui_ms', d.ms_de) end;
end $$;

create function public.ef_jour(jeton text, jour int, r text) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton);
begin
 if j is null then return prive.err('deconnecte'); end if;
 if r is null or r !~ '^[01]{10}$' or jour is null or abs(jour - (current_date - date '1970-01-01')) > 1 then return prive.err('Score refusé.'); end if;
 insert into prive.jours values(j, jour, r) on conflict do nothing; return '{}'::json;
end $$;

create function public.ef_publier(jeton text, type text, valeur text) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton);
begin
 if j is null then return prive.err('deconnecte'); end if;
 if type is null or type not in ('record', 'region', 'rang', 'flamme') or valeur is null or valeur !~ '^[0-9A-Za-zÀ-ÿ'' -]{1,40}$' then return prive.err('Refusé.'); end if;
 if prive.trop('fil:'||j, 40, '1 hour') then return '{}'::json; end if;
 insert into prive.fil(joueur, type, valeur) values(j, type, valeur);
 delete from prive.fil f where f.joueur = j and f.cree < now() - interval '60 days'; return '{}'::json;
end $$;

create function public.ef_bravo(jeton text, fil bigint) returns json language plpgsql security definer set search_path = '' as $$
declare j uuid := prive.qui(jeton);
begin
 if j is null then return prive.err('deconnecte'); end if;
 insert into prive.bravos(fil, joueur) select f.id, j from prive.fil f where f.id = ef_bravo.fil and f.joueur in (select prive.amis_de(j)) on conflict do nothing;
 return '{}'::json;
end $$;

-- Ceinture et bretelles : rien d'accessible hors des fonctions ef_*
do $$ declare t text; f text; begin
 for t in select tablename from pg_tables where schemaname = 'prive' loop execute format('alter table prive.%I enable row level security', t); end loop;
 execute 'revoke all on all tables in schema prive from public, anon, authenticated';
 execute 'revoke all on all functions in schema prive from public, anon, authenticated';
 for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'ef\_%' loop
  execute format('revoke all on function %s from public, authenticated', f); execute format('grant execute on function %s to anon', f); end loop;
end $$;
