-- Allow 'style_skill' doc_type in skill_documents for the 25 Animation Styles pack
alter table public.skill_documents
  drop constraint if exists skill_documents_doc_type_check;

alter table public.skill_documents
  add constraint skill_documents_doc_type_check
  check (
    doc_type in (
      'setup_guide',
      'global_skill',
      'account_skill',
      'workflow_prompt',
      'style_skill'
    )
  );
