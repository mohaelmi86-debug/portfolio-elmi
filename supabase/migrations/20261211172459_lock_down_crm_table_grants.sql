-- PORFOLIO CRM hardening.
-- All CRM reads and writes go through the authenticated admin-leads Edge Function.
-- Direct Data API access is intentionally disabled for anon/authenticated roles.
revoke all privileges on table
  public.contact_leads,
  public.crm_activity_history,
  public.crm_clients,
  public.crm_interactions,
  public.crm_documents,
  public.crm_payments
from anon, authenticated;

grant all privileges on table
  public.contact_leads,
  public.crm_activity_history,
  public.crm_clients,
  public.crm_interactions,
  public.crm_documents,
  public.crm_payments
to service_role;
