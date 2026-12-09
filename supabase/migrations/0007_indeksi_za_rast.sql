-- Indeksi za veći broj igrača (dodati u bazu 9. 12. 2026).
-- Niz dana i rang lista traže partije po igraču; provera klipova traži odgovore po pitanju.
create index if not exists plays_user_date_idx on public.plays (user_id, quiz_date) where user_id is not null;
create index if not exists play_answers_item_idx on public.play_answers (item_id);
