-- Optional card video: plays on a project's card in place of the cover image.
-- Safe to run more than once (including if an earlier version of this file was already run).

alter table public.projects
  add column if not exists video text not null default '';

-- Let the portfolio bucket accept videos as well as images, with no size cap of its own.
-- Uploads are then limited only by the project-wide "Upload file size limit"
-- (Supabase → Storage → Settings): 50 MB per file on the Free plan, adjustable on Pro.
update storage.buckets
set file_size_limit = null,
    allowed_mime_types = array[
      'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif',
      'video/mp4', 'video/webm', 'video/quicktime'
    ]
where id = 'portfolio';
