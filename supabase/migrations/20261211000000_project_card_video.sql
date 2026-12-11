-- Optional card video: a short muted loop that plays on a project's card in place of the cover image.
-- Safe to run more than once.

alter table public.projects
  add column if not exists video text not null default '';

-- Let the portfolio bucket accept short video clips as well as images.
-- 50 MB is the largest single upload the Supabase free plan allows.
update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array[
      'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif',
      'video/mp4', 'video/webm', 'video/quicktime'
    ]
where id = 'portfolio';
