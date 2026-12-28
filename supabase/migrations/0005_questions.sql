-- Questions stored in Supabase for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- Requires 0001, 0002, 0003, and 0004 first.
-- The owner pastes this file; the app never uses a secret or service_role key.
-- Do not apply this from the app. The owner reviews and runs it.
--
-- After this migration, quiz questions are members-only. questions/sample.json
-- stays in the repo as a public example and backup. References stay in
-- references/references.json for now.

create table if not exists public.questions (
  id text primary key,
  type text not null,
  prompt text not null,
  choices jsonb,
  match_columns jsonb,
  correct_answer jsonb not null,
  explanation text,
  difficulty text,
  qualifications text[] not null default '{}',
  topic text,
  reference_id text,
  reference_detail text,
  reference text,
  image jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  updated_by uuid default auth.uid()
);

alter table public.questions add column if not exists type text;
alter table public.questions add column if not exists prompt text;
alter table public.questions add column if not exists choices jsonb;
alter table public.questions add column if not exists match_columns jsonb;
alter table public.questions add column if not exists correct_answer jsonb;
alter table public.questions add column if not exists explanation text;
alter table public.questions add column if not exists difficulty text;
alter table public.questions add column if not exists qualifications text[] not null default '{}';
alter table public.questions add column if not exists topic text;
alter table public.questions add column if not exists reference_id text;
alter table public.questions add column if not exists reference_detail text;
alter table public.questions add column if not exists reference text;
alter table public.questions add column if not exists image jsonb;
alter table public.questions add column if not exists active boolean not null default true;
alter table public.questions add column if not exists created_at timestamptz not null default now();
alter table public.questions add column if not exists updated_at timestamptz not null default now();
alter table public.questions add column if not exists created_by uuid default auth.uid();
alter table public.questions add column if not exists updated_by uuid default auth.uid();

alter table public.questions drop constraint if exists questions_type_check;
alter table public.questions
  add constraint questions_type_check
  check (type in ('multiple-choice', 'true-false', 'fill-in', 'matching'));

alter table public.questions drop constraint if exists questions_difficulty_check;
alter table public.questions
  add constraint questions_difficulty_check
  check (difficulty in ('basic', 'intermediate', 'advanced'));

alter table public.questions drop constraint if exists questions_prompt_not_blank;
alter table public.questions
  add constraint questions_prompt_not_blank
  check (char_length(trim(prompt)) > 0);

create or replace function public.set_questions_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  return new;
end;
$$;

drop trigger if exists questions_set_updated_at on public.questions;
create trigger questions_set_updated_at
before update on public.questions
for each row
execute procedure public.set_questions_updated_at();

alter table public.questions enable row level security;

drop policy if exists questions_select_active_member on public.questions;
create policy questions_select_active_member
on public.questions
for select
to authenticated
using (
  active = true
  and exists (
    select 1
    from public.members
    where email = lower(auth.jwt() ->> 'email')
      and active = true
  )
);

drop policy if exists questions_select_admin on public.questions;
create policy questions_select_admin
on public.questions
for select
to authenticated
using (public.is_admin());

drop policy if exists questions_insert_admin on public.questions;
create policy questions_insert_admin
on public.questions
for insert
to authenticated
with check (public.is_admin());

drop policy if exists questions_update_admin on public.questions;
create policy questions_update_admin
on public.questions
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke all on table public.questions from public, anon, authenticated;
grant select, insert, update on table public.questions to authenticated;

revoke all on function public.set_questions_updated_at() from public, anon, authenticated;

-- Seed the 16 sample questions. Existing ids are left unchanged.
insert into public.questions (
  id, type, prompt, choices, match_columns, correct_answer, explanation,
  difficulty, qualifications, topic, reference_id, reference_detail, reference,
  image, active
) values
  ('sample-mc-pfd', 'multiple-choice', 'On a typical recreational boat, what should every person wear while the boat is underway?', '[{"value": "pfd", "text": "A properly fitted personal flotation device (life jacket)"}, {"value": "hat", "text": "A baseball cap only"}, {"value": "sunglasses", "text": "Sunglasses only"}, {"value": "jacket", "text": "A rain jacket only"}]'::jsonb, null, '"pfd"'::jsonb, 'A properly fitted life jacket helps keep a person afloat if they fall overboard. Hats, sunglasses, and rain jackets do not replace a PFD.', 'basic', array['Crew']::text[], 'Personal flotation', 'example-boat-crew', 'Chapter 1, life jackets', 'Example reference', null, true),
  ('sample-tf-alcohol', 'true-false', 'Alcohol can impair judgment, balance, and reaction time while boating.', null, null, 'true'::jsonb, 'Alcohol affects coordination and decision-making. Those effects are dangerous on the water, where conditions can change quickly.', 'basic', array['Crew', 'Coxswain']::text[], 'Safe operation', 'example-boat-crew', 'Chapter 2, safe operation', 'Example reference', null, true),
  ('sample-mc-lookout', 'multiple-choice', 'Why should someone keep a lookout while a boat is moving?', '[{"value": "see", "text": "To see other boats, people, and hazards in time to react"}, {"value": "radio", "text": "To keep the radio turned off"}, {"value": "anchor", "text": "To drop anchor while underway"}, {"value": "speed", "text": "To go as fast as possible"}]'::jsonb, null, '"see"'::jsonb, 'A lookout watches for traffic, swimmers, and obstacles so the operator can slow down or change course before a close call.', 'basic', array['Crew', 'Coxswain', 'Aircrew']::text[], 'Lookout', 'example-boat-crew', 'Chapter 3, lookout', 'Example reference', null, true),
  ('sample-fill-starboard', 'fill-in', 'When you face the bow (front) of a boat, the right side is called the ____.', null, null, '["starboard", "the starboard side", "starboard side"]'::jsonb, 'Facing forward, the right side is starboard and the left side is port.', 'basic', array['Crew']::text[], 'Boat terminology', 'example-boat-crew', 'Chapter 1, boat terms', 'Example reference', null, true),
  ('sample-match-sides', 'matching', 'Match each boat-direction term to its meaning when you face the bow.', '[{"value": "port", "text": "Port"}, {"value": "starboard", "text": "Starboard"}, {"value": "bow", "text": "Bow"}]'::jsonb, '[{"value": "left", "text": "Left side"}, {"value": "right", "text": "Right side"}, {"value": "front", "text": "Front of the boat"}]'::jsonb, '{"port": "left", "starboard": "right", "bow": "front"}'::jsonb, 'Facing the bow, port is left, starboard is right, and the bow is the front of the boat.', 'basic', array['Crew', 'Aircrew']::text[], 'Boat terminology', 'example-boat-crew', 'Chapter 1, boat terms', 'Example reference', null, true),
  ('sample-fill-port', 'fill-in', 'When you face the bow (front) of a boat, the left side is called the ____.', null, null, '["port", "the port side", "port side"]'::jsonb, 'Facing forward, the left side is port and the right side is starboard. These names stay the same no matter which way a person is looking on deck.', 'intermediate', array['Crew', 'Coxswain']::text[], 'Boat terminology', 'example-boat-crew', 'Chapter 1, boat terms', 'Example reference', null, true),
  ('sample-match-lights', 'matching', 'Match each navigation light to its usual color on a typical power-driven recreational boat.', '[{"value": "port", "text": "Port sidelight"}, {"value": "starboard", "text": "Starboard sidelight"}, {"value": "stern", "text": "Stern light"}]'::jsonb, '[{"value": "red", "text": "Red"}, {"value": "green", "text": "Green"}, {"value": "white", "text": "White"}]'::jsonb, '{"port": "red", "starboard": "green", "stern": "white"}'::jsonb, 'A common arrangement is a red light on the port side, a green light on the starboard side, and a white stern light. These colors help other boats tell which way a vessel is heading at night.', 'intermediate', array['Crew', 'Coxswain', 'Aircrew']::text[], 'Navigation lights', 'example-nav-rules', 'Rule sample, lights', 'Example reference', null, true),
  ('sample-tf-weather', 'true-false', 'A small-boat operator should check the weather forecast before getting underway.', null, null, 'true'::jsonb, 'Wind, waves, and storms can build quickly. Checking the forecast helps the operator decide whether the trip is reasonable.', 'intermediate', array['Coxswain']::text[], 'Weather', 'example-boat-crew', 'Chapter 4, weather', 'Example reference', null, true),
  ('sample-mc-vhf', 'multiple-choice', 'On a marine VHF radio in the United States, which channel is commonly used for distress, safety, and calling?', '[{"value": "16", "text": "Channel 16"}, {"value": "7", "text": "Channel 7"}, {"value": "1", "text": "Channel 1"}, {"value": "88", "text": "Channel 88 only"}]'::jsonb, null, '"16"'::jsonb, 'Channel 16 is the common hailing and distress channel on marine VHF radio. After contact, stations usually move to a working channel.', 'intermediate', array['Coxswain', 'Aircrew']::text[], 'Communications', 'example-aircrew', 'Section 2, radio', 'Example reference', null, true),
  ('sample-mc-coldwater', 'multiple-choice', 'If someone falls into cold water, what is a useful first action while help is on the way?', '[{"value": "float", "text": "Keep a life jacket on and limit unnecessary swimming"}, {"value": "clothes", "text": "Remove all clothing immediately"}, {"value": "dive", "text": "Dive repeatedly to stay warm"}, {"value": "drink", "text": "Drink seawater"}]'::jsonb, null, '"float"'::jsonb, 'A life jacket helps the person float with less effort. Extra swimming uses energy and can speed heat loss in cold water.', 'intermediate', array['Crew', 'Aircrew']::text[], 'Cold water', 'example-boat-crew', 'Chapter 5, cold water', 'Example reference', null, true),
  ('sample-mc-buoys', 'multiple-choice', 'In U.S. waters that use the IALA-B buoyage system, which memory aid describes how to pass red nun buoys when returning from sea?', '[{"value": "rrr", "text": "Red, right, returning: keep red buoys to starboard when returning from sea"}, {"value": "left", "text": "Keep red buoys to port when returning from sea"}, {"value": "ignore", "text": "Red buoys may be ignored in daylight"}, {"value": "anchor", "text": "Tie up to the first red buoy you see"}]'::jsonb, null, '"rrr"'::jsonb, 'In the U.S. IALA-B system, a common memory aid is "red, right, returning." When returning from sea, red buoys are kept on the vessel''s right (starboard) side.', 'advanced', array['Coxswain', 'Aircrew']::text[], 'Aids to navigation', 'example-nav-rules', 'Section 4, lateral buoys', 'Example reference', null, true),
  ('sample-tf-night', 'true-false', 'At night, a boat operator should slow down if visibility or background lights make it hard to see other vessels.', null, null, 'true'::jsonb, 'Night travel needs extra caution. Slowing down gives more time to identify lights and avoid a collision.', 'advanced', array['Coxswain']::text[], 'Night operations', 'example-nav-rules', 'Section 5, night operations', 'Example reference', null, true),
  ('sample-fill-mayday', 'fill-in', 'The spoken distress call used on marine radio for grave and imminent danger is ____.', null, null, '["mayday", "may day"]'::jsonb, 'Mayday is the spoken distress call for grave and imminent danger. It is repeated so nearby stations can hear it clearly.', 'advanced', array['Coxswain', 'Aircrew']::text[], 'Communications', 'example-aircrew', 'Section 2, distress calls', 'Example reference', null, true),
  ('sample-match-buoys', 'matching', 'Match each common U.S. lateral buoy description to the side it usually marks when returning from sea.', '[{"value": "red-nun", "text": "Red nun buoy"}, {"value": "green-can", "text": "Green can buoy"}]'::jsonb, '[{"value": "starboard", "text": "Keep to starboard when returning from sea"}, {"value": "port", "text": "Keep to port when returning from sea"}]'::jsonb, '{"red-nun": "starboard", "green-can": "port"}'::jsonb, 'When returning from sea in the U.S. IALA-B system, red buoys are kept to starboard and green buoys are kept to port.', 'advanced', array['Coxswain']::text[], 'Aids to navigation', 'example-nav-rules', 'Section 4, lateral buoys', 'Example reference', null, true),
  ('sample-mc-red-nun-image', 'multiple-choice', 'Look at the diagram. When returning from sea in the U.S. IALA-B system, where should this red nun buoy usually be kept?', '[{"value": "starboard", "text": "To starboard"}, {"value": "port", "text": "To port"}, {"value": "ahead", "text": "Dead ahead only"}, {"value": "ignore", "text": "It may be ignored in daylight"}]'::jsonb, null, '"starboard"'::jsonb, 'When returning from sea in the U.S. IALA-B system, red buoys are usually kept to starboard.', 'advanced', array['Coxswain', 'Aircrew']::text[], 'Aids to navigation', 'example-nav-rules', 'Section 4, red nun buoy', 'Example reference', '{"src": "images/red-nun-buoy.svg", "alt": "Diagram of a red cone-shaped nun buoy floating on the water", "caption": "Example diagram of a red nun buoy.", "credit": "Original sample diagram"}'::jsonb, true),
  ('sample-mc-green-can-image', 'multiple-choice', 'Look at the diagram. When returning from sea in the U.S. IALA-B system, where should this green can buoy usually be kept?', '[{"value": "port", "text": "To port"}, {"value": "starboard", "text": "To starboard"}, {"value": "anchor", "text": "Tie up to the buoy"}, {"value": "ignore", "text": "It may be ignored in daylight"}]'::jsonb, null, '"port"'::jsonb, 'When returning from sea in the U.S. IALA-B system, green buoys are usually kept to port.', 'intermediate', array['Crew', 'Coxswain']::text[], 'Aids to navigation', 'example-nav-rules', 'Section 4, green can buoy', 'Example reference', '{"src": "images/green-can-buoy.svg", "alt": "Diagram of a green cylinder-shaped can buoy floating on the water", "caption": "Example diagram of a green can buoy.", "credit": "Original sample diagram"}'::jsonb, true)
on conflict (id) do nothing;
