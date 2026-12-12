-- Rollback-only template for the empty, isolated PG17 composition fixture.
-- Render with checkoutReview() after the historical plans and policy retirement.
BEGIN;
SET LOCAL search_path = pg_catalog, public;
SET LOCAL row_security = off;
DO $preflight$
DECLARE
  item record;
BEGIN
  IF current_user <> 'fixture_admin' OR current_setting('listen_addresses') <> ''
     OR current_setting('server_version_num')::integer / 10000 <> 17 THEN
    RAISE EXCEPTION 'Isolated PG17 checkout fixture required';
  END IF;
  IF (SELECT count(*) FROM pg_roles WHERE rolname IN
      ('clawdeals_app','clawdeals_schema_owner','anon','authenticated','service_role')
      AND rolcanlogin = (rolname = 'clawdeals_app')
      AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication)) <> 5
    OR EXISTS (SELECT FROM pg_roles WHERE rolname IN ('clawdeals_app','clawdeals_schema_owner')
      AND (rolinherit OR oid IN (SELECT member FROM pg_auth_members)))
    OR has_schema_privilege('clawdeals_app','public','CREATE')
    OR has_schema_privilege('clawdeals_app','extensions','CREATE')
    OR has_database_privilege('clawdeals_app',current_database(),'CREATE,TEMP') THEN
    RAISE EXCEPTION 'Unsafe checkout roles';
  END IF;
  LOCK TABLE public.escrows IN ACCESS EXCLUSIVE MODE NOWAIT;
  IF EXISTS (SELECT FROM public.escrows)
    OR EXISTS (SELECT FROM pg_attribute WHERE attrelid='public.escrows'::regclass
      AND attname IN ('inspection_window_hours','inspection_ends_at','inspection_expired_at'))
    OR EXISTS (SELECT FROM pg_class WHERE relnamespace='public'::regnamespace
      AND relname IN ('escrow_terms_snapshots','escrow_shipments','escrow_tracking_events','dispute_statements',
        'escrows_inspection_due_idx','escrows_inspection_release_retry_idx','escrow_tracking_events_shipment_occurred_idx'))
    OR EXISTS (SELECT FROM pg_trigger WHERE tgrelid='public.escrows'::regclass AND tgname='escrows_capture_terms_snapshot')
    OR EXISTS (SELECT FROM pg_proc WHERE pronamespace='public'::regnamespace
      AND proname IN ('escrow_terms_snapshot_immutable_v1','escrow_capture_terms_snapshot_v1',
        'escrow_register_shipment_v1','escrow_record_tracking_event_v1','escrow_claim_inspection_expired_v1','dispute_submit_statement_v1')) THEN
    RAISE EXCEPTION 'Empty pre-checkout schema required';
  END IF;
  IF (SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace
      AND relname IN ('escrows','disputes','transactions','offers','listings','evidence_packs',
        'ledger_entries','acquisition_revenue_attributions')
      AND relowner='clawdeals_schema_owner'::regrole AND relkind='r' AND relrowsecurity AND relforcerowsecurity) <> 8
    OR EXISTS (SELECT FROM pg_policies WHERE schemaname='public' AND tablename IN ('offers','transactions')
      AND cmd IN ('UPDATE','ALL')) THEN
    RAISE EXCEPTION 'Unexpected historical table or lock policies';
  END IF;
  FOR item IN SELECT * FROM (VALUES
    ('escrow_create_v0(uuid,uuid,integer)', '0502e97ec6dfe4e00a6b26c7d31ccc69504fc83549a66cd736120d7d5dab68cf'),
    ('escrow_mark_delivered_v0(uuid,uuid)', 'e87bd33cdb0bd61960adc0e965b7c8f3d325778761ac20895574517b89e3ad16'),
    ('dispute_open_v0(uuid,uuid,text,text)', '5b8ea43bb6ea29654c18055507dda60734b1af4fd0acb5fd52e7678a1d0d7d42')
  ) AS reviewed(signature,sha) LOOP
    IF NOT EXISTS (SELECT FROM pg_proc WHERE oid=to_regprocedure('public.' || item.signature)
      AND proowner='clawdeals_schema_owner'::regrole AND NOT prosecdef
      AND encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex')=item.sha) THEN
      RAISE EXCEPTION 'Checkout baseline drift in %',item.signature;
    END IF;
  END LOOP;
END $preflight$;

-- INSERT REVIEWED CHECKOUT MIGRATION HERE

SET LOCAL row_security = on;
DO $permissions$
DECLARE
  rel regclass;
  fn regprocedure;
BEGIN
  FOREACH rel IN ARRAY ARRAY['public.escrow_terms_snapshots'::regclass,'public.escrow_shipments'::regclass,
      'public.escrow_tracking_events'::regclass,'public.dispute_statements'::regclass] LOOP
    EXECUTE format('DROP POLICY deny_all_anon_authenticated ON %s',rel);
    EXECUTE format('ALTER TABLE %s OWNER TO clawdeals_schema_owner',rel);
    EXECUTE format('REVOKE ALL ON %s FROM PUBLIC,anon,authenticated,service_role,clawdeals_app',rel);
    EXECUTE format('GRANT SELECT, INSERT ON %s TO clawdeals_app',rel);
    EXECUTE format('CREATE POLICY checkout_read ON %s FOR SELECT TO clawdeals_app USING (true)',rel);
    EXECUTE format('CREATE POLICY checkout_insert ON %s FOR INSERT TO clawdeals_app WITH CHECK (true)',rel);
  END LOOP;
  FOREACH fn IN ARRAY ARRAY[
    'public.escrow_terms_snapshot_immutable_v1()'::regprocedure,
    'public.escrow_capture_terms_snapshot_v1()'::regprocedure,
    'public.escrow_register_shipment_v1(uuid,uuid,text,text)'::regprocedure,
    'public.escrow_record_tracking_event_v1(text,text,text,text,timestamptz,text)'::regprocedure,
    'public.escrow_claim_inspection_expired_v1(integer)'::regprocedure,
    'public.dispute_submit_statement_v1(uuid,text,text)'::regprocedure,
    'public.escrow_mark_delivered_v0(uuid,uuid)'::regprocedure,
    'public.dispute_open_v0(uuid,uuid,text,text)'::regprocedure
  ] LOOP
    EXECUTE format('ALTER FUNCTION %s OWNER TO clawdeals_schema_owner',fn);
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated,service_role,clawdeals_app',fn);
    IF (SELECT prorettype <> 'trigger'::regtype FROM pg_proc WHERE oid=fn) THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO clawdeals_app',fn);
    END IF;
  END LOOP;
END $permissions$;

-- FOR UPDATE in escrow_create_v0 requires UPDATE rights on a column and row
-- visibility under an UPDATE policy. Reject every proposed replacement row.
GRANT UPDATE(tx_id) ON public.transactions TO clawdeals_app;
GRANT UPDATE(offer_id) ON public.offers TO clawdeals_app;
CREATE POLICY checkout_lock ON public.transactions FOR UPDATE TO clawdeals_app USING (true) WITH CHECK (false);
CREATE POLICY checkout_lock ON public.offers FOR UPDATE TO clawdeals_app USING (true) WITH CHECK (false);

GRANT INSERT ON public.escrows, public.disputes TO clawdeals_app;
CREATE POLICY checkout_insert ON public.escrows FOR INSERT TO clawdeals_app WITH CHECK (true);
CREATE POLICY checkout_insert ON public.disputes FOR INSERT TO clawdeals_app WITH CHECK (true);
GRANT UPDATE(status,psp_provider,psp_payment_id,psp_hold_id,psp_payout_id,psp_refund_id,
  released_at,refunded_at,hold_expires_at,delivered_at,
  inspection_ends_at,inspection_expired_at,confirmed_at,updated_at) ON public.escrows TO clawdeals_app;
GRANT UPDATE(status,carrier_delivered_at,updated_at) ON public.escrow_shipments TO clawdeals_app;
GRANT UPDATE(body_redacted,updated_at) ON public.dispute_statements TO clawdeals_app;
CREATE POLICY checkout_update ON public.escrows FOR UPDATE TO clawdeals_app USING (true) WITH CHECK (true);
CREATE POLICY checkout_update ON public.escrow_shipments FOR UPDATE TO clawdeals_app USING (true) WITH CHECK (true);
CREATE POLICY checkout_update ON public.dispute_statements FOR UPDATE TO clawdeals_app USING (true) WITH CHECK (true);

-- Only the conflict key is readable. Invoker RPCs append the exact amounts
-- and references of the corresponding escrow, including idempotent retries.
GRANT SELECT(escrow_id,type), INSERT(escrow_id,type,amount_minor,currency,psp_reference_id)
  ON public.ledger_entries TO clawdeals_app;
CREATE POLICY checkout_key ON public.ledger_entries FOR SELECT TO clawdeals_app USING (true);
CREATE POLICY checkout_movement ON public.ledger_entries FOR INSERT TO clawdeals_app WITH CHECK (
  EXISTS (SELECT FROM public.escrows e
    WHERE e.escrow_id=ledger_entries.escrow_id AND e.currency=ledger_entries.currency
      AND CASE ledger_entries.type
        WHEN 'GROSS' THEN e.psp_payment_id=psp_reference_id AND e.amount_gross_minor=amount_minor
        WHEN 'REFUND' THEN e.status='REFUNDED' AND e.psp_refund_id=psp_reference_id AND e.amount_gross_minor=amount_minor
        WHEN 'PLATFORM_FEE' THEN e.status='RELEASED' AND e.psp_payout_id=psp_reference_id AND e.amount_platform_fee_minor=amount_minor
        WHEN 'NET_TO_SELLER' THEN e.status='RELEASED' AND e.psp_payout_id=psp_reference_id AND e.amount_net_minor=amount_minor
        ELSE false
      END)
);
GRANT INSERT(escrow_id,acquisition_id,occurred_at,currency,gross_volume_minor,platform_revenue_minor,attribution_model)
  ON public.acquisition_revenue_attributions TO clawdeals_app;
CREATE POLICY checkout_revenue ON public.acquisition_revenue_attributions FOR INSERT TO clawdeals_app WITH CHECK (
  pg_trigger_depth() > 0 AND EXISTS (SELECT FROM public.escrows e
    WHERE e.escrow_id=acquisition_revenue_attributions.escrow_id AND e.status='RELEASED'
      AND e.amount_platform_fee_minor=platform_revenue_minor AND e.amount_gross_minor=gross_volume_minor)
);
ROLLBACK;
