-- Apply after the writer upgrade and verified conversion of existing records.
-- This is a storage format guard. Only the edge reader can validate the ciphertext.
alter table public.feedback
  add constraint feedback_content_protected
  check (left(content, 6) = 'cs:v1:' and jsonb_typeof(substr(content, 7)::jsonb) = 'object');
