-- ============================================================
-- CampusAI — Additional SQL: search_files RPC
-- Run this in Supabase SQL Editor AFTER running schema.sql
-- ============================================================

-- Full-text search function used by GET /api/files/search
create or replace function search_files(
  search_query text,
  p_user_id    uuid,
  p_subject_code text default null,
  p_file_type  text default null,
  p_limit      int  default 20
)
returns table (
  id           uuid,
  display_name text,
  subject_code text,
  file_type    file_type_enum,
  summary      text,
  created_at   timestamptz,
  snippet      text
)
language plpgsql
security definer
as $$
begin
  return query
  select
    f.id,
    f.display_name,
    f.subject_code,
    f.file_type,
    f.summary,
    f.created_at,
    -- Return a text snippet for the search result
    coalesce(
      left(f.summary, 120),
      left(f.extracted_text, 120),
      ''
    ) as snippet
  from public.files f
  where
    f.user_id = p_user_id
    and f.search_vector @@ plainto_tsquery('english', search_query)
    and (p_subject_code is null or f.subject_code = p_subject_code)
    and (p_file_type is null or f.file_type::text = p_file_type)
  order by
    ts_rank(f.search_vector, plainto_tsquery('english', search_query)) desc,
    f.created_at desc
  limit p_limit;
end;
$$;
