-- Partner applications (Partner werden / Nachweise-Prüfung)
-- Einmalig im Supabase SQL-Editor ausführen: Dashboard → SQL Editor → New query → einfügen → Run.
--
-- Die Tabelle wird nur serverseitig (Service-Key) gelesen/geschrieben.
-- RLS ist aktiv und es gibt bewusst KEINE öffentlichen Policies,
-- damit niemand über den anon-Key Bewerber-Daten auslesen kann.

create table if not exists public.partner_anfragen (
    id           bigint generated always as identity primary key,
    typ          text not null,                       -- 'schaedlingsbekaempfer' | 'kooperation'
    name         text not null,
    email        text not null,
    telefon      text not null,
    firma        text,
    plz          text,
    anmerkung    text,                                -- enthält intern "[Dokumente: <ordner>]"
    status       text not null default 'neu',         -- 'neu' | 'geprueft' | 'abgelehnt'
    erstellt_am  timestamptz not null default now()
);

create index if not exists partner_anfragen_email_idx  on public.partner_anfragen (lower(email));
create index if not exists partner_anfragen_status_idx on public.partner_anfragen (status);

alter table public.partner_anfragen enable row level security;

