/** Applied in order, once each. Never edit one that was released: add another. */
export const migrations = [
  `create table ideas (
     id uuid primary key default uuidv7(),
     title text not null,
     notes text not null default '',
     status text not null default 'new'
       check (status in ('new', 'chosen', 'done', 'discarded')),
     created_at timestamptz(3) not null default now(),
     updated_at timestamptz(3) not null default now()
   )`,
]
