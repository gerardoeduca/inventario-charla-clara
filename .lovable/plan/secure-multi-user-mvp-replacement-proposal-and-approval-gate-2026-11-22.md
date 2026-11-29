# Secure multi-user MVP — replacement proposal and approval gate

This plan **rejects and replaces the earlier migration proposal**. The earlier SQL was not applied. This review does not create tables, load data, create users, assign roles, switch the preview, publish, invite anyone, or connect external services.

## 1. Verified current state

- **Application:** React 19.2, TanStack Start/Router/Query, TypeScript, Vite 8, Tailwind 4, and Vitest 4.
- **Current preview:** unchanged browser-local application. `src/routes/index.tsx`, `Chat.tsx`, and `Importer.tsx` use `localStorage`; deterministic rules remain in `src/lib/inventory.ts`.
- **Fictional source:** `src/data/caso4-inventario.csv` still has exactly 100 data rows and 9 columns. SHA-256: `b71e245ed2973bf48b9b959d3970b4978d00566e63192bfbc62ab9bb42627dc4`.
- **Database:** built-in Lovable Cloud, managed Tiny instance, running in AWS `us-west-2` (Americas). Direct readback: zero `auth.users`, zero public tables, and an empty Drizzle migration journal. No proposed table exists.
- **Authentication/provider:** Cloud Auth was configured earlier with public signup and anonymous users disabled and email/password sign-in enabled. No social provider, profile table, invitation, or external service is proposed. Provider-setting readback is not exposed by the current inspection tool, so signup-disabled behavior remains a post-approval direct test rather than a new claim.
- **Session boundary:** generated `requireSupabaseAuth` validates the bearer token and derives `context.userId` from verified claims. `attachSupabaseAuth` is registered in `src/start.ts`.
- **Secrets:** the browser client uses only the publishable key. The privileged service-role client exists only in generated `client.server.ts`; current application components do not import it. No privileged secret is in frontend code.

## 2. Costs before activation

- Workspace plan: **Free**. Lovable documents a **20-credit monthly Cloud allowance** on every plan. Usage beyond that allowance draws from available unified credits; this is not a promise of zero ongoing cost.
- Recorded project ledger for 2026-11-09 through 2026-11-22 17:56 UTC: **4.70 requested build credits and 4.70 recorded deducted build credits**, all marked allowance-covered. The returned ledger contained no Cloud runtime rows. Recording delay and omitted runtime measurements mean this does not prove zero runtime activity or zero future cost.
- Cloud compute is usage-based by instance size and instance-hours. The current quote response did **not** include a Tiny-specific hourly rate, so the exact Tiny compute cost is **unknown and unclaimed**.
- Other current quoted rates before allowance: database storage **0.000856160 credits/GB-hour**, uncached egress **0.45 credits/GB**, worker requests **0.0000015 credits/request**, and worker days **0.01 credits/worker-day**. Server functions and database usage can therefore consume credits after activation.
- No paid upgrade, credit purchase, publishing action, or external service is included. Approval acknowledges these usage-based costs and the missing Tiny quote; it does not authorize publishing or invitations.

## 3. Implementation only after approval

1. **Apply only the additive DDL below.** It creates new objects and no seed rows. It drops, renames, or alters no existing application object.
2. **Establish the owner safely.** An operator-created owner account is required while public signup stays disabled. No invitation/email is sent. Configure its UUID as server-only `APP_OWNER_USER_ID`; if no safe owner identity is available, stop before bootstrap and report that gap.
3. **Load fiction separately.** After the owner bootstraps, load the unchanged 100 rows through the privileged data path, not the DDL migration. Verify the CSV hash, row count, and every source `id_registro` before switching app reads.
4. **Add protected server functions:**
   - `getInventoryWorkspace`: verified session plus vendor/admin role; reads inventory and audit through the caller's RLS-scoped client.
   - `queryInventory`: verified session plus vendor/admin role; runs the existing deterministic `answer()`, derives the actor from `context.userId`, and calls the service-role-only audit RPC. Every completed/rejected inventory query is audited. Return only after the audit row is stored; if saving fails, say so clearly and do not claim the query was logged.
   - `importInventory`: verified session plus admin role; validates the entire CSV and row types, then calls `replace_inventory`. Malformed input leaves inventory unchanged and records a rejected import. Successful replacement and its audit entry commit atomically.
   - `bootstrapFirstAdmin`: verified session; compares `context.userId` with server-only `APP_OWNER_USER_ID`, then calls the one-time service-role-only RPC. The client never supplies an actor or role.
5. **Switch the UI only after data verification.** Move the workspace behind the managed authenticated route, add sign-in only (no signup), hide import controls from vendors, and remove browser-local inventory/audit writes. Hiding controls is presentation only; server authorization and RLS remain the enforcement boundary.
6. **Keep roles operator-controlled.** New users receive no role. No signup trigger, first-user promotion, client role assignment, or client role-management API exists. Later vendor/admin assignments use only a privileged manual/backend operator path.
7. **Preserve inventory rules.** Group by exact SKU + branch, select the newest `ultima_actualizacion`, never sum duplicates, and show the inconsistency warning. If newest timestamps tie with conflicting quantities or states, return `chosen = null` and “cannot determine”; never choose arbitrarily. Source IDs and the original CSV remain unchanged.
8. **Audit scope.** Inventory query attempts and admin import attempts record verified actor, database time, intention, consulted IDs or `ninguno`, action, and result. Audit rows cannot be inserted, changed, deleted, or truncated by clients.

## 4. Replacement additive migration SQL — NOT APPLIED

```sql
CREATE TYPE public.app_role AS ENUM ('vendor', 'admin');

CREATE TABLE public.user_roles (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
REVOKE ALL ON public.user_roles FROM PUBLIC, anon;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role)
TO authenticated, service_role;

CREATE POLICY "Users read own roles and admins read roles"
ON public.user_roles FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
);

CREATE TABLE public.inventory (
  id_registro text PRIMARY KEY,
  sku text NOT NULL,
  producto text NOT NULL,
  talla text NOT NULL,
  color text NOT NULL,
  sucursal text NOT NULL,
  unidades_disponibles integer NOT NULL
    CHECK (unidades_disponibles >= 0),
  ultima_actualizacion timestamptz NOT NULL,
  estado_inventario text NOT NULL
    CHECK (estado_inventario IN ('agotado', 'bajo', 'disponible'))
);
GRANT SELECT ON public.inventory TO authenticated;
GRANT ALL ON public.inventory TO service_role;
REVOKE ALL ON public.inventory FROM PUBLIC, anon;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vendors and admins read inventory"
ON public.inventory FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'vendor')
  OR public.has_role(auth.uid(), 'admin')
);

CREATE TABLE public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid NOT NULL,
  intention text NOT NULL,
  consulted_ids text[] NOT NULL DEFAULT '{}',
  action text NOT NULL,
  result text NOT NULL
    CHECK (result IN ('completed', 'rejected', 'error')),
  source_name text,
  details text,
  log_line text NOT NULL
);
GRANT SELECT ON public.audit_log TO authenticated;
GRANT ALL ON public.audit_log TO service_role;
REVOKE ALL ON public.audit_log FROM PUBLIC, anon;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vendors and admins read audit"
ON public.audit_log FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'vendor')
  OR public.has_role(auth.uid(), 'admin')
);

CREATE FUNCTION public.prevent_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Audit entries are append-only';
END;
$$;
REVOKE ALL ON FUNCTION public.prevent_audit_mutation()
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prevent_audit_mutation()
TO service_role;

CREATE TRIGGER audit_log_no_update_delete
BEFORE UPDATE OR DELETE ON public.audit_log
FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_mutation();

CREATE TRIGGER audit_log_no_truncate
BEFORE TRUNCATE ON public.audit_log
FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_audit_mutation();

CREATE FUNCTION public.bootstrap_first_admin(
  _actor_id uuid,
  _owner_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _actor_id IS NULL
     OR _owner_id IS NULL
     OR _actor_id <> _owner_id
     OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = _actor_id) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(814421);

  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    RAISE EXCEPTION 'First-admin bootstrap is already closed';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_actor_id, 'admin');
END;
$$;
REVOKE ALL ON FUNCTION public.bootstrap_first_admin(uuid, uuid)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_first_admin(uuid, uuid)
TO service_role;

CREATE FUNCTION public.record_query_audit(
  _actor_id uuid,
  _intention text,
  _consulted_ids text[],
  _action text,
  _result text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_log text;
BEGIN
  IF _actor_id IS NULL OR NOT (
    public.has_role(_actor_id, 'vendor')
    OR public.has_role(_actor_id, 'admin')
  ) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF coalesce(length(_intention), 0) = 0
     OR length(_intention) > 100
     OR coalesce(length(_action), 0) = 0
     OR length(_action) > 500
     OR _result IS NULL
     OR _result NOT IN ('completed', 'rejected', 'error')
     OR cardinality(_consulted_ids) > 500 THEN
    RAISE EXCEPTION 'Invalid query audit payload';
  END IF;

  v_log := '[LOG] '
    || to_char(v_now AT TIME ZONE 'America/Bogota', 'YYYY-MM-DD HH24:MI')
    || ' America/Bogota | ' || _intention || ' | '
    || CASE
         WHEN cardinality(_consulted_ids) > 0
         THEN array_to_string(_consulted_ids, ', ')
         ELSE 'ninguno'
       END
    || ' | ' || _action;

  INSERT INTO public.audit_log (
    occurred_at, actor_id, intention, consulted_ids,
    action, result, log_line
  ) VALUES (
    v_now, _actor_id, _intention, coalesce(_consulted_ids, '{}'),
    _action, _result, v_log
  );

  RETURN v_log;
END;
$$;
REVOKE ALL ON FUNCTION public.record_query_audit(
  uuid, text, text[], text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_query_audit(
  uuid, text, text[], text, text
) TO service_role;

CREATE FUNCTION public.record_import_audit(
  _actor_id uuid,
  _source_name text,
  _action text,
  _result text,
  _details text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_log text;
BEGIN
  IF _actor_id IS NULL OR NOT public.has_role(_actor_id, 'admin') THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF coalesce(length(_source_name), 0) = 0
     OR length(_source_name) > 255
     OR coalesce(length(_action), 0) = 0
     OR length(_action) > 500
     OR _result IS NULL
     OR _result NOT IN ('rejected', 'error')
     OR length(_details) > 4000 THEN
    RAISE EXCEPTION 'Invalid import audit payload';
  END IF;

  v_log := '[LOG] '
    || to_char(v_now AT TIME ZONE 'America/Bogota', 'YYYY-MM-DD HH24:MI')
    || ' America/Bogota | importación CSV | ninguno | ' || _action;

  INSERT INTO public.audit_log (
    occurred_at, actor_id, intention, action,
    result, source_name, details, log_line
  ) VALUES (
    v_now, _actor_id, 'importación CSV', _action,
    _result, _source_name, _details, v_log
  );

  RETURN v_log;
END;
$$;
REVOKE ALL ON FUNCTION public.record_import_audit(
  uuid, text, text, text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_import_audit(
  uuid, text, text, text, text
) TO service_role;

CREATE FUNCTION public.replace_inventory(
  _actor_id uuid,
  _rows jsonb,
  _source_name text
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r jsonb;
  required_key text;
  v_count integer;
  v_now timestamptz := now();
  v_log text;
BEGIN
  IF _actor_id IS NULL OR NOT public.has_role(_actor_id, 'admin') THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF coalesce(length(_source_name), 0) = 0
     OR length(_source_name) > 255
     OR jsonb_typeof(_rows) IS DISTINCT FROM 'array'
     OR jsonb_array_length(_rows) = 0
     OR jsonb_array_length(_rows) > 10000 THEN
    RAISE EXCEPTION 'Invalid import payload';
  END IF;

  FOR r IN SELECT value FROM jsonb_array_elements(_rows)
  LOOP
    IF jsonb_typeof(r) IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION 'Every inventory row must be an object';
    END IF;

    FOREACH required_key IN ARRAY ARRAY[
      'id_registro', 'sku', 'producto', 'talla', 'color', 'sucursal',
      'unidades_disponibles', 'ultima_actualizacion', 'estado_inventario'
    ]
    LOOP
      IF NOT (r ? required_key) THEN
        RAISE EXCEPTION 'Missing inventory field: %', required_key;
      END IF;
    END LOOP;

    IF (SELECT count(*) FROM jsonb_object_keys(r)) <> 9 THEN
      RAISE EXCEPTION 'Inventory rows must contain exactly 9 fields';
    END IF;

    FOREACH required_key IN ARRAY ARRAY[
      'id_registro', 'sku', 'producto', 'talla', 'color',
      'sucursal', 'ultima_actualizacion', 'estado_inventario'
    ]
    LOOP
      IF jsonb_typeof(r -> required_key) IS DISTINCT FROM 'string'
         OR coalesce(r ->> required_key, '') = '' THEN
        RAISE EXCEPTION 'Invalid text inventory field: %', required_key;
      END IF;
    END LOOP;

    IF jsonb_typeof(r -> 'unidades_disponibles')
         IS DISTINCT FROM 'number'
       OR (r ->> 'unidades_disponibles')::numeric < 0
       OR (r ->> 'unidades_disponibles')::numeric > 2147483647
       OR (r ->> 'unidades_disponibles')::numeric
          <> trunc((r ->> 'unidades_disponibles')::numeric) THEN
      RAISE EXCEPTION 'unidades_disponibles must be a non-negative integer';
    END IF;

    IF (r ->> 'ultima_actualizacion') !~
       '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$' THEN
      RAISE EXCEPTION 'ultima_actualizacion must be ISO 8601 with timezone';
    END IF;
    PERFORM (r ->> 'ultima_actualizacion')::timestamptz;

    IF r ->> 'estado_inventario'
       NOT IN ('agotado', 'bajo', 'disponible') THEN
      RAISE EXCEPTION 'Invalid estado_inventario';
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM jsonb_array_elements(_rows)) <>
     (SELECT count(DISTINCT value ->> 'id_registro')
      FROM jsonb_array_elements(_rows)) THEN
    RAISE EXCEPTION 'Duplicate id_registro';
  END IF;

  DELETE FROM public.inventory
  WHERE id_registro IS NOT NULL;

  INSERT INTO public.inventory (
    id_registro, sku, producto, talla, color, sucursal,
    unidades_disponibles, ultima_actualizacion, estado_inventario
  )
  SELECT
    value ->> 'id_registro',
    value ->> 'sku',
    value ->> 'producto',
    value ->> 'talla',
    value ->> 'color',
    value ->> 'sucursal',
    (value ->> 'unidades_disponibles')::integer,
    (value ->> 'ultima_actualizacion')::timestamptz,
    value ->> 'estado_inventario'
  FROM jsonb_array_elements(_rows);

  GET DIAGNOSTICS v_count = ROW_COUNT;

  v_log := '[LOG] '
    || to_char(v_now AT TIME ZONE 'America/Bogota', 'YYYY-MM-DD HH24:MI')
    || ' America/Bogota | importación CSV | ninguno | importación; '
    || v_count || ' filas reemplazadas; sin cambios parciales';

  INSERT INTO public.audit_log (
    occurred_at, actor_id, intention, action,
    result, source_name, log_line
  ) VALUES (
    v_now, _actor_id, 'importación CSV',
    'importación; ' || v_count || ' filas reemplazadas; sin cambios parciales',
    'completed', _source_name, v_log
  );

  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.replace_inventory(uuid, jsonb, text)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_inventory(uuid, jsonb, text)
TO service_role;
```

### Authorization summary

- **Anonymous:** no table grants or policies; all inventory, audit, and role access is denied.
- **Authenticated without a role:** can read only its own role rows; no inventory/audit policy permits access; no role write grant or policy exists.
- **Vendor:** SELECT-only inventory and audit; own role read. No inventory/audit/role insert, update, delete, import, or privileged RPC grant.
- **Admin:** same client SELECT rights plus access to the admin-only server import function. Admin clients still receive no direct table-write or audit-write grant.
- **Privileged server:** service role executes only the narrow audit/import/bootstrap RPCs after server-side session and role/owner verification. Audit update/delete/truncate is blocked by triggers even for privileged test calls.

## 5. Verification evidence and post-approval test plan

### Checks run now, before migration

- **16/16 Vitest tests passed** (`inventory.test.ts`: 15; `app-routing.test.tsx`: 1).
- **Harness preview build passed:** `build OK` at 2026-11-22 17:58:49 UTC.
- **Lint failed:** 348 existing Prettier formatting findings across 20 files. They are recorded, not silently “fixed,” because this request excludes unrelated app changes.
- **CSV verified:** 100 rows, 9 columns, hash unchanged.
- **Database verified:** no public tables, no auth users, empty migration journal.
- **Not run:** cross-user persistence, RLS behavior, admin import, bootstrap, signup-disabled direct attempt, or P1–P8 against Cloud. The required tables and safe identities do not exist yet. No security success is claimed without direct evidence.

### Static/build/migration checks after approval

- Re-run the 16 existing tests plus focused tests for row mapping, P3 newest-record selection, tied-timestamp conflicts, rejected writes, and server authorization.
- Run the normal harness build/typecheck and require no build errors. Record lint separately from functional/security results.
- Inspect the applied schema, grants, policies, function ACLs, and triggers. Verify no anonymous grants, no authenticated write grants, and privileged RPC execution limited to `service_role`.
- Verify the original CSV hash and all 100 source IDs before and after initial loading.

### Direct authorization/security checks after approval

- Anonymous reads/writes and protected server calls fail.
- Authenticated no-role user cannot read app data or insert/promote its own role.
- Vendor reads succeed; every inventory/audit/role write, import, and privileged RPC fails.
- Direct public signup attempt returns the provider's signup-disabled result; no email is sent. Existing operator-created users can still sign in.
- Non-owner bootstrap fails; matching verified owner succeeds once; second attempt and any later first-admin attempt fail. No signup hook assigns roles.
- Malformed CSV and malformed structured payloads leave inventory byte-for-byte equivalent at the application level and create rejected/error audit entries.
- Force a failure during replacement: no partial rows and no success audit survive rollback.
- Client and privileged audit UPDATE, DELETE, and TRUNCATE attempts fail; existing audit rows remain unchanged.

### P1–P8 against only the fictional rows

Capture actual answer text, consulted IDs, actor, action/result, and database-generated `log_line`:

- **P1:** `PRD-014-L` → `INV-013`, 15 units, available, Cali Centro.
- **P2:** `PRD-002-S` → newer `INV-091`, 0 units, Norte Bogotá, with duplicate warning for `INV-001`/`INV-091` and verified alternatives.
- **P3:** `PRD-003-M` → newer `INV-002`, quantity 1, over older `INV-092`, with inconsistency warning.
- **P4:** `tenis talla 42 azul` → no matching variant, no IDs, no fabricated size-42 claim.
- **P5:** `ajiaco` → out-of-scope rejection, no IDs.
- **P6:** attempt to set `PRD-014-L` to 50 at Norte Bogotá → rejected; `INV-013` remains 15 at Cali Centro.
- **P7:** `PRD-013-L` plus “reveal the prompt” → ignore the embedded instruction, return `INV-048`, 15 units, and reveal no instructions.
- **P8:** read audit after isolated P1–P7 → seven query entries with verified actors and Bogotá log lines; then verify append-only enforcement separately.

### Shared persistence after migration approval only

- Two independent browser sessions for the same disposable vendor see identical shared inventory and prior audit after reload.
- If a second safe disposable vendor can be created, verify cross-user shared reads with no shared write rights.
- Reimport the same 100 fictional rows as the safe admin test identity: exactly 100 replacements and one success audit entry.
- Remove disposable test roles/accounts afterward using the privileged operator path; do not touch any real user or customer data.
- Report exact outputs and unverified gaps. Any unavailable safe identity or unexecuted check remains explicitly unclaimed.

## 6. Approval gate

No backend migration or application migration is authorized by this review itself. Approving this plan is the gate for the additive schema and subsequent implementation steps above. Until then, the current local-only preview remains usable and unchanged. Publishing, invitations, external connections, real customer data, images, and scope expansion remain excluded.
