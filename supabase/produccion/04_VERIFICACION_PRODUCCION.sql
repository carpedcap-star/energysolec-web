-- =====================================================================================================
-- 04_VERIFICACION_PRODUCCION.sql — Energy Solutions Ecuador · energysolec-web
-- Verificación de SOLO LECTURA (la transacción se declara read only: Postgres rechazaría cualquier escritura).
-- ARCHIVO GENERADO por scripts/generar-sql-produccion.mjs: no lo edites a mano.
--
-- Devuelve una tabla con una fila por comprobación: ✓ correcto · ✗ hay que corregirlo · ! aviso (se resuelve
-- desde el panel). La fila 0 resume el resultado.
--
-- Qué compara:
--   · Huella del esquema: tablas, columnas, RLS, permisos de anon, políticas, funciones (cuerpo, firma,
--     SECURITY DEFINER, search_path, propietario y quién puede ejecutarlas), disparadores, restricciones,
--     índices, tipos y buckets, contra la base en la que se probaron las migraciones 0001–0013.
--     Única normalización: CR+LF → LF en el cuerpo de las funciones (lo introduce el portapapeles de Windows).
--   · Lo que Supabase Cloud agrega por su cuenta (rls_auto_enable() y su disparador ensure_rls) se acepta solo
--     si es idéntico a la versión revisada; cualquier otra función de más es un problema.
--   · Simulación de visitantes: entra como anon y como un usuario autenticado sin perfil, confirma que no ven
--     ninguna fila privada y que no pueden invocar las funciones del servidor.
--   · Ninguna SECURITY DEFINER invocable por la API salvo current_role_is(roles app_role[]), y sin CREATE en public.
--   · Superadministrador y datos iniciales.
--
-- NO se puede comprobar desde SQL (configuración del servicio de Auth, de la API o de Vercel):
--   1. Registros públicos desactivados («Allow new users to sign up» = OFF) y proveedor Email activo.
--   2. Site URL de Authentication (https://www.energysolec.com).
--   3. Que las claves en Vercel sean las correctas: sb_publishable_… en NEXT_PUBLIC_SUPABASE_ANON_KEY y
--      sb_secret_… SOLO en SUPABASE_SERVICE_ROLE_KEY.
--   4. Que la API REST exponga el esquema public (Settings → API → Exposed schemas; viene así por defecto).
--   Ver las instrucciones en supabase/produccion/LEEME.md.
-- =====================================================================================================

set transaction read only;
set search_path = public, extensions;
do $pre$ begin
  if to_regclass('public.profiles') is null then raise exception 'La base todavía no tiene el esquema: ejecuta primero 01_MIGRACIONES_PRODUCCION.sql.'; end if;
end $pre$;
select set_config('ese.verif_visitantes', 'no se ejecutó la simulación', false);

-- Simulación de visitantes: anon y un usuario autenticado cualquiera (sin perfil ni cuenta comercial).
do $sim$
declare
  t text; n bigint; fugas text[] := '{}'; who text;
  privadas text[] := array['profiles', 'audit_log', 'trade_accounts', 'leads', 'lead_activities', 'consents', 'solar_resource_cache', 'solar_studies', 'bill_uploads', 'orders', 'order_items', 'order_status_history', 'outbound_messages', 'events', 'rate_limits', 'cron_runs', 'industrial_requests', 'industrial_documents'];
  rpc_servidor text[] := array['public.app_actor()', 'public.actor_role_is(array[''superadmin'']::public.app_role[])', 'public.hit_rate_limit(''verificacion-04'', 1, 1)', 'public.next_advisor()', 'public.claim_outbound(0, 1)', 'public.prune_rate_limits(2000000000)'];
begin
  if current_setting('transaction_read_only') <> 'on' then
    perform set_config('ese.verif_visitantes', 'la transacción no es de solo lectura: ejecuta el archivo completo de una vez', false);
    return;
  end if;
  foreach who in array array['anon', 'authenticated'] loop
    perform set_config('request.jwt.claims', case when who = 'anon' then '{"role":"anon"}'
      else '{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}' end, true);
    execute format('set local role %I', who);
    foreach t in array privadas loop
      begin
        execute format('select count(*) from public.%I', t) into n;
        if n > 0 then fugas := fugas || (who || ' ve ' || n || ' fila(s) de ' || t); end if;
      exception when insufficient_privilege then null;
      end;
    end loop;
    begin
      select count(*) into n from public.site_settings where key = 'notifications';
      if n > 0 then fugas := fugas || (who || ' ve el correo de avisos internos'); end if;
    exception when insufficient_privilege then null;
    end;
    begin
      select count(*) into n from public.product_prices where tier <> 'final';
      if n > 0 then fugas := fugas || (who || ' ve ' || n || ' precio(s) de instalador/distribuidor'); end if;
    exception when insufficient_privilege then null;
    end;
    begin
      select count(*) into n from storage.objects where bucket_id in ('private-docs', 'bills', 'project-docs', 'reports');
      if n > 0 then fugas := fugas || (who || ' ve ' || n || ' archivo(s) privados'); end if;
    exception when insufficient_privilege then null;
    end;
    -- Funciones solo para el servidor: invocarlas debe fallar por permisos. Si alguna llegara a ejecutarse, la
    -- transacción de solo lectura impide que escriba, y se informa como fuga.
    foreach t in array rpc_servidor loop
      begin
        execute 'select ' || t;
        fugas := fugas || (who || ' puede ejecutar ' || split_part(t, '(', 1) || '()');
      exception when insufficient_privilege then null;
        when others then fugas := fugas || (who || ' puede ejecutar ' || split_part(t, '(', 1) || '()');
      end;
    end loop;
    reset role;
  end loop;
  perform set_config('request.jwt.claims', '', true);
  perform set_config('ese.verif_visitantes', case when cardinality(fugas) = 0 then 'ok' else array_to_string(fugas, '; ') end, false);
end
$sim$;

with
esperado as (select '{
  "buckets": {"bills":"publico=false | limite=4194304 | tipos={application/pdf,image/jpeg,image/png,image/webp}","private-docs":"publico=false | limite=sin límite | tipos=todos","project-docs":"publico=false | limite=4194304 | tipos={application/pdf,image/jpeg,image/png,image/webp,text/csv,application/acad,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet}","public-media":"publico=true | limite=sin límite | tipos=todos","reports":"publico=false | limite=sin límite | tipos=todos"},
  "disparadores": {"blog_posts.audit_blog_posts":"a5e59ea270a316c620e8d4ba4fcc55c1","brands.audit_brands":"0d41df62e0a28eccc796bb9a81fbf0ca","calc_params.audit_calc_params":"445c60c9da76f3335ce5fad798eabad2","company_stats.audit_company_stats":"7ff04b988db65c7f145dd6fa4eb7f9e6","content_blocks.audit_content_blocks":"dfae0099b05f3004e7a819ccb95d160b","industrial_requests.audit_industrial_requests":"ea8ca4af468ff2ca9a73ecc1e2ec4c8c","leads.audit_leads":"7cdc62c960e0e030efab0954a5ec7756","leads.t_lead_stage":"5a0e8ae2b1a7e357e60250c0b99025f0","leads.t_leads_upd":"b1a54937687b30f37435736774ad3c5c","orders.audit_orders":"6c4e355c75aab84374d373dd2bed402a","orders.t_guard_payment":"e5e95b4d072469d3a6679d6b3df7a5a5","orders.t_order_status":"b9e851c44a1636759194cd16cdd7d27e","orders.t_orders_upd":"db0c8c0be03a3cd636f4fe7a43d5922f","product_prices.audit_product_prices":"ef75a5e791b4bcb3407ea0aa5cf0e8c1","products.audit_products":"514119c983abffae6f3c2c3c01dc1576","products.t_products_upd":"22635284140c7b210497e9bf40e2698d","profiles.audit_profiles":"31afc744f3f95ef62128b1b2fca909ed","projects.audit_projects":"a01de33022b1ced5e3790cf168ff76ce","projects.t_projects_upd":"7ed6b5b5b8dda546f91045b50d336ab3","services.audit_services":"ec67c2ce1134b71014fc41177a2caaab","site_settings.audit_site_settings":"222cc84ff8a30a32f37eccddedab837e","tariffs.audit_tariffs":"8ed57dfd6aff6d0b40970c27d46bc674","trade_accounts.audit_trade_accounts":"69839a1ee4226e60959f9bbc96740fff","trade_accounts.t_guard_trade":"f7f921d1b9f2832552bd6c3f2a6c29f5"},
  "funciones": {"actor_role_is(roles app_role[])":"f3b08ec0324c16dddd3b36a7069e3a9a | propietario=postgres | ejecutan=service_role","app_actor()":"ecd878dfeb39e6adc11e2d8a03562ee1 | propietario=postgres | ejecutan=service_role","audit_trigger()":"66a672942293526537b43c599e2dc1c1 | propietario=postgres | ejecutan=","claim_outbound(p_limit integer, p_lease_seconds integer)":"ccad7f2022587ad1af5bbb504f06d45f | propietario=postgres | ejecutan=service_role","current_role_is(roles app_role[])":"e7f04e5aa937858fb372da5c1c0e3514 | propietario=postgres | ejecutan=PUBLIC,anon,authenticated,service_role","guard_payment_verification()":"4da99f8d615832964c947c71e91b7983 | propietario=postgres | ejecutan=","guard_trade_account()":"490baebffffa5a7b517b1f6353f6c097 | propietario=postgres | ejecutan=","hit_rate_limit(p_bucket text, p_max integer, p_window_seconds integer)":"d0aa29e09a50c8631979beda02c1f7d2 | propietario=postgres | ejecutan=service_role","log_lead_stage()":"6557fe38a5556574c189366d39619af1 | propietario=postgres | ejecutan=","log_order_status()":"2b6f7d4ba1872a7f823e74fe674c5bd6 | propietario=postgres | ejecutan=","next_advisor()":"38c4f3db0e7a38a57857539e97325823 | propietario=postgres | ejecutan=service_role","prune_rate_limits(p_older_than_seconds integer)":"1f2b51f48effbe107cbe194b41549230 | propietario=postgres | ejecutan=service_role","touch_updated_at()":"0e2598a6684a7b330edb0d3ab6128a9f | propietario=postgres | ejecutan="},
  "indices": {"audit_log_pkey":"699c2e83d7415b2bc46801f073cacbb8","bill_uploads_lead_idx":"02f5125d900215b11618d582e47ccaa9","bill_uploads_pending_idx":"c618f11ba53f4a4ad649745b5506528f","bill_uploads_pkey":"d953b0dad874158fa1766f41974a9d6e","bill_uploads_study_idx":"9260cbd62b78697346c027fee2a9edd9","blog_posts_pkey":"491b514b4364875246a89bae4a4bb3a8","blog_posts_slug_key":"92789a4e316730bccf5b60a49e1537e8","brand_assets_pkey":"7c043b585f0a618c2e586826a9087d40","brands_pkey":"ae45118b61ff0fa6dbd210a794b75402","brands_slug_key":"fe1c65d01acc58566d38ead3db03821c","calc_params_pkey":"6289da1360a470465b9c47901b523299","calc_params_version_key":"7734e36ca13c08d9f292e2a8e86c40bf","company_stats_pkey":"92de1781419b63e7f1a749b912d27317","consents_email_purpose_at_idx":"9a10826370fac477cb1e8642d397a577","consents_pkey":"7c66ca847126e7d242e7056b1b895e2a","content_blocks_page_slot_key":"fba34b7ac8b7ca4996d175fefa00ad17","content_blocks_pkey":"d653efc04ce6056ac149d068870d960a","cron_runs_pkey":"443ebe47eeebc66b4033e391577d8551","cron_runs_started_idx":"0dcafc4d231e5dadaad51be5bb7df2c9","events_name_at_idx":"50b64aadba3db0ce9b92a9af38daa5fe","events_pkey":"246140ed37b0df04b471c7497b018d6f","industrial_documents_orphan_idx":"c85e756008404a2515b8c6e574fb415e","industrial_documents_pkey":"26bc87f1fb0496fa04888c171895d716","industrial_documents_request_idx":"86d58d28d3837d7827648283a1e359aa","industrial_documents_storage_path_key":"86e5e43b1708289a4132adbc11a8e718","industrial_requests_lead_idx":"b99e2d6c8b9ed9194a06feb79861417c","industrial_requests_pkey":"87977c99bb6ead91b167221fb306868f","industrial_requests_status_idx":"12698cfdb0f94bd1aa6d594ec528a919","lead_activities_pkey":"a90d174a51063f0b4e311af8bdd0ada4","leads_advisor_id_idx":"93bf325de9039fe97172ddce50f1b15e","leads_created_at_idx":"7781f5d04d9fbfdf78d1f43e8db07282","leads_email_idx":"6a49b7c039c63f6b7843684a5e0e4bb2","leads_next_activity_idx":"0674efedc1be613832422507a56a178c","leads_pkey":"0635523c43f98327e1a600927c94d62e","leads_stage_idx":"182189e9c228b3a6e64e381643c37e17","media_pkey":"de42dddaffde00d0ffadc1def887d73d","one_active_params":"051a98594d3891cfc0fb64e40ecd7204","order_items_pkey":"51a09886298025fcd36679c401c34777","order_status_history_pkey":"93159cc91bed774c0d382a2d59dc4175","orders_number_key":"f0b7b940f740d0454e2b4f6d0a6f3a05","orders_pkey":"1e861b2316e46c7c69d0d3b4f87ca0f0","orders_trade_account_idx":"5737f711f5e71a561100dccd3c84c1d5","outbound_created_idx":"2212f7a93d2cc9047915235634793ca4","outbound_due_idx":"9a8641bf183f8e8de728dd6ee694d3fd","outbound_messages_pkey":"fce1a5db7bde3812c05aa960b26038e2","product_categories_pkey":"7d5db506800474df0167a3d84fae1db5","product_categories_slug_key":"560d4046302ab9701d474e6a09c7d214","product_prices_pkey":"5d5a61424ef9ca8496421243842a9640","product_relations_pkey":"43e5160a76f05c755255a91b0d0c8007","products_pkey":"365d71f4c98da1d65f9d0171c912d0d0","products_sku_key":"2263d80f4b6330f2e4b7e64406ac10ec","products_slug_key":"9ac078b1f1ef799ae3643bcbb0ac6c5b","profiles_email_key":"673037437674d4b4be4e8f0f1819ec73","profiles_pkey":"b7142bbffc23de763c1bd9f00489ec05","project_media_one_cover":"ef416d11433a28d9a226fd5e1db57afb","project_media_pkey":"a3705cdfffd5f3a0129fb7fbe2e322d5","projects_pkey":"9f690e29f908397e6155686f952ce88a","projects_slug_key":"4161d8a564ce990944224b8c92cf685d","rate_limits_pkey":"d99f1694e883d1fd4372ad319edd363f","seo_meta_pkey":"cbf881efdc2776664734b3f3c42fcaf8","services_pkey":"ca3f9977086e4e2a32a4fc3a0d08afc0","services_slug_key":"fbbfedcd2572304e793b02e8a133895b","site_settings_pkey":"174cb160fefd0077980b459e4cad8e58","solar_cache_fetched_idx":"3ba68cb7c3d863efbbc45b50e6230c58","solar_resource_cache_pkey":"57afaad6afe8516ead7897f96b79cbef","solar_studies_code_key":"6c1f3df0b5d323c0a9028a5ae4ee013b","solar_studies_pkey":"d79c08c6a5c94613d56896ff52476607","tariffs_pkey":"e879d097bf841575d95017304a31222f","trade_accounts_email_live":"caca5baf5a24869ac1e5f4b5823b43cd","trade_accounts_pkey":"db5bf4f1a23fac9c493987022425de24","trade_accounts_ruc_live":"66f3a422b26449398cd9456e188a4fbe","trade_accounts_status_idx":"4885a22442ac053bfc87f314083e69c3","trade_accounts_user_id_key":"8de0f67229652f65bc7d91ef165dfedf"},
  "opcionales": {"ensure_rls":"ddl_command_end | rls_auto_enable() | activo=true | CREATE TABLE, CREATE TABLE AS, SELECT INTO | propietario=postgres","funciones":{"rls_auto_enable()":"846ec2fbff751d24b890656d63c3a9bf | propietario=postgres | ejecutan=PUBLIC,anon,authenticated,service_role"}},
  "politicas": {"public.audit_log.staff_read":"39d4b9bb7d1cfa7888c0bbe2de283445","public.bill_uploads.staff_all":"b08aa0bce3f127e3aa55a6a876e55c81","public.blog_posts.pub_read":"c70b139f4d9c81320b4a47bd865c7829","public.blog_posts.staff_all":"0dab66eaaad1bbdb6c15facbcb44ad58","public.brand_assets.pub_read":"cab83b4ae971acfde584ff2f2dc2b315","public.brand_assets.staff_all":"806d2ae23a0ea0c0a06c37c51fe0d8b2","public.brands.pub_read":"15fa22b693a6220d27c047337a2588e0","public.brands.staff_all":"806d2ae23a0ea0c0a06c37c51fe0d8b2","public.calc_params.staff_all":"8f9f8c0b985df436b5a6dec3d549a5d9","public.calc_params.staff_read":"cf39e111a4e6fb1e57a20a0d739a7573","public.company_stats.pub_read":"2561175664df410d07727bf536450630","public.company_stats.staff_all":"f688a408c1f51ac27e8caf3da3ea14c1","public.consents.staff_read":"39d4b9bb7d1cfa7888c0bbe2de283445","public.content_blocks.pub_read":"15fa22b693a6220d27c047337a2588e0","public.content_blocks.staff_all":"0dab66eaaad1bbdb6c15facbcb44ad58","public.cron_runs.cron_runs_staff_read":"39d4b9bb7d1cfa7888c0bbe2de283445","public.events.staff_read":"286d1b2038103800e8d19cc68a4b8340","public.industrial_documents.industrial_documents_staff":"50b97dce7d6f59f9764a5503cc113a6b","public.industrial_requests.industrial_requests_eval":"563663bcd985d175ffd31c0e1056e8ae","public.industrial_requests.industrial_requests_staff":"50b97dce7d6f59f9764a5503cc113a6b","public.lead_activities.act_read":"646ffd6210c66b24d5889e4897c087d0","public.lead_activities.act_write":"13529aa746d85316a11eac7c09023be7","public.leads.leads_mgmt":"31be31cf7a0e107e0a210b76a8801a44","public.leads.leads_mkt":"8f9f6576be77698ac7aeee27d4076ade","public.leads.leads_sales":"42d126a554ca301b9e83762439f001cb","public.leads.leads_sales_upd":"fe13c105b44f66fbfbc4cd9726c082ac","public.media.pub_read":"db3f22dec939f5bf4421e8c387b1e1ec","public.media.staff_all":"7d4a47476a78e1f7558eb2cb146291c2","public.order_items.staff_all":"1130772ffffa82ca0e1acddc521a579e","public.order_status_history.staff_read":"55ea4b404490654b6a3531b35db618d9","public.orders.staff_all":"1130772ffffa82ca0e1acddc521a579e","public.outbound_messages.staff_all":"f688a408c1f51ac27e8caf3da3ea14c1","public.product_categories.pub_read":"04e3a6c1a8ce317e18126be8a7dd1c30","public.product_categories.staff_all":"f8d20f18d0337f2f955a3e5eb9bff977","public.product_prices.pub_read_final":"c1619e8ebe7cf1f44daf150e8daa44ec","public.product_prices.staff_all":"a3ecc998ca33524e0a3181da9946f855","public.product_prices.trade_read":"1724f4d2c05a97f6d694ff43d63576c9","public.product_relations.pub_read":"04e3a6c1a8ce317e18126be8a7dd1c30","public.product_relations.staff_all":"f8d20f18d0337f2f955a3e5eb9bff977","public.products.pub_read":"15fa22b693a6220d27c047337a2588e0","public.products.staff_all":"f8d20f18d0337f2f955a3e5eb9bff977","public.profiles.admin_write":"1323928e122e9eb5b9940721b2fca065","public.profiles.self_read":"8641dd289a3955a06b2a0c1fab7ca5e1","public.profiles.staff_read_advisors":"0c6e0bdc70137555630b71e9b92febd1","public.project_media.pub_read":"5fce9041202c0dee9b4d72ab4b2f14a9","public.project_media.staff_all":"16a3b8c586d29512300df028cf27abf9","public.projects.pub_read":"15fa22b693a6220d27c047337a2588e0","public.projects.staff_all":"16a3b8c586d29512300df028cf27abf9","public.seo_meta.pub_read":"04e3a6c1a8ce317e18126be8a7dd1c30","public.seo_meta.staff_all":"0dab66eaaad1bbdb6c15facbcb44ad58","public.services.pub_read":"15fa22b693a6220d27c047337a2588e0","public.services.staff_all":"0dab66eaaad1bbdb6c15facbcb44ad58","public.site_settings.pub_read":"93a457374479fa00719024eea835cb6f","public.site_settings.staff_all":"0dab66eaaad1bbdb6c15facbcb44ad58","public.solar_resource_cache.solar_cache_staff_read":"7d7eb525dc472254a53a519cf3982cd6","public.solar_studies.staff_all":"b08aa0bce3f127e3aa55a6a876e55c81","public.tariffs.staff_all":"8f9f8c0b985df436b5a6dec3d549a5d9","public.tariffs.staff_read":"cf39e111a4e6fb1e57a20a0d739a7573","public.trade_accounts.own_trade":"036ecd59e0a902367d033f64d943cc51","public.trade_accounts.staff_all":"0c84265ab0adede866b62e2345ede38a","storage.objects.media_staff":"c16d0d6bb4da2e1381b58108bb032b59","storage.objects.private_docs_staff_read":"625663fcea35aa67b5ac90696389a38a","storage.objects.private_docs_staff_write":"bd163febe14c971e69e596b46a636a66","storage.objects.private_staff_read":"6d3237ad0dd6ae0d80401a5f51e315dc","storage.objects.project_docs_staff_read":"61010c1c8cce558107fa042f2c1fb217"},
  "restricciones": {"audit_log.audit_log_action_check":"3fa559eca18c8ef13beb856a2c231fad","audit_log.audit_log_actor_fkey":"89dec1f8bb1d8157b75f0a1bd7095dc4","audit_log.audit_log_pkey":"4c6419b3704337bbfe50f018842a9ad3","bill_uploads.bill_uploads_confirmed_has_study":"d0fb5867d4aa775b53f3b81684ad458b","bill_uploads.bill_uploads_lead_id_fkey":"4e0aef2ce9939ecc54fd0016c832ec7a","bill_uploads.bill_uploads_pkey":"4c6419b3704337bbfe50f018842a9ad3","bill_uploads.bill_uploads_study_id_fkey":"989baa5659cc50258169804fa4e82974","blog_posts.blog_posts_author_id_fkey":"d932fb98bddbe0b45ab4921946621fe2","blog_posts.blog_posts_cover_fkey":"3d3f6673ea90ed02340b59bd575eaccf","blog_posts.blog_posts_pkey":"4c6419b3704337bbfe50f018842a9ad3","blog_posts.blog_posts_slug_key":"687397275d0e852fb2a4b50394adffee","brand_assets.brand_asset_has_source":"69eb2ca566f5f9dffb1b94e0f0646cdf","brand_assets.brand_asset_url_https":"8095066d442fd828e6d25cdaecce5e5e","brand_assets.brand_assets_brand_id_fkey":"b630fcd0028ba70bc76c673aa805a665","brand_assets.brand_assets_kind_check":"37a54bc68b4db94a22aec9dd4e753aa2","brand_assets.brand_assets_media_id_fkey":"5255903e13630676c2d632220383f148","brand_assets.brand_assets_pkey":"4c6419b3704337bbfe50f018842a9ad3","brands.brands_logo_fkey":"afeae51de5cdc42f107906268b628a56","brands.brands_pkey":"4c6419b3704337bbfe50f018842a9ad3","brands.brands_product_image_fkey":"12d8efcdd3c2426bd847e970bd39f3ec","brands.brands_relationship_doc_fkey":"aaaff37a033cf7aa21beae64c26d3af0","brands.brands_slug_key":"687397275d0e852fb2a4b50394adffee","brands.relationship_verified_needs_backup":"b8e6422f02fe79b6f6ff66c9180f3ac5","calc_params.calc_params_created_by_fkey":"55e2649d82a1aef66a67c5cf4852368e","calc_params.calc_params_pkey":"4c6419b3704337bbfe50f018842a9ad3","calc_params.calc_params_version_key":"91233c385c1ccf845e69511c8ac7fbd7","company_stats.company_stats_pkey":"4c6419b3704337bbfe50f018842a9ad3","consents.consents_lead_id_fkey":"78b43fed76b672be1f353a01e4ef1f75","consents.consents_pkey":"4c6419b3704337bbfe50f018842a9ad3","consents.consents_purpose_check":"bd38bef67388ec5edbbedfb87a15c52b","content_blocks.content_blocks_page_slot_key":"e8aa3cb867933c79522d38b673556da9","content_blocks.content_blocks_pkey":"4c6419b3704337bbfe50f018842a9ad3","cron_runs.cron_runs_actor_fkey":"89dec1f8bb1d8157b75f0a1bd7095dc4","cron_runs.cron_runs_pkey":"4c6419b3704337bbfe50f018842a9ad3","cron_runs.cron_runs_trigger_check":"70a9fa0962e780484407c86e27703563","events.events_pkey":"4c6419b3704337bbfe50f018842a9ad3","industrial_documents.industrial_documents_kind_check":"dd02644dfd07a10bed1fb5812fd24c7a","industrial_documents.industrial_documents_pkey":"4c6419b3704337bbfe50f018842a9ad3","industrial_documents.industrial_documents_request_id_fkey":"803c1121aecc9f9fdf08a48729b4e298","industrial_documents.industrial_documents_size_bytes_check":"59370134f9465e619af79e8b9e74c3e2","industrial_documents.industrial_documents_storage_path_key":"0927748ee0c0c1848334f147e44534a4","industrial_requests.industrial_eval_closed":"6936f5206c948956e24874a86a01ae81","industrial_requests.industrial_requests_eval_kwp_check":"34f7699eba8fe5dee3c420fa91f6e5c5","industrial_requests.industrial_requests_eval_status_check":"b383f2910b8e7874261cd4d45ee60341","industrial_requests.industrial_requests_evaluated_by_fkey":"f25af2d490635a44c4560d7d81f09e6e","industrial_requests.industrial_requests_lead_id_fkey":"4e0aef2ce9939ecc54fd0016c832ec7a","industrial_requests.industrial_requests_pkey":"4c6419b3704337bbfe50f018842a9ad3","industrial_requests.industrial_requests_ruc_check":"e06ae9f1f9368e3f7f2591250f7377a4","industrial_requests.industrial_requests_solutions_check":"598e69bf943e6915545ac3fa30b326ef","lead_activities.lead_activities_actor_fkey":"89dec1f8bb1d8157b75f0a1bd7095dc4","lead_activities.lead_activities_kind_check":"8cbde48eb39e1cf0e770d24d1e11c8ee","lead_activities.lead_activities_lead_id_fkey":"4e0aef2ce9939ecc54fd0016c832ec7a","lead_activities.lead_activities_pkey":"4c6419b3704337bbfe50f018842a9ad3","leads.leads_advisor_id_fkey":"a8792ce1cb8867e74e071a28588b3154","leads.leads_pkey":"4c6419b3704337bbfe50f018842a9ad3","media.media_kind_check":"d4f527dcf09fd2d1c4848b4b124c5050","media.media_pkey":"4c6419b3704337bbfe50f018842a9ad3","order_items.order_items_order_id_fkey":"25aa7307969164af40ae7aa4a4b0d54e","order_items.order_items_pkey":"4c6419b3704337bbfe50f018842a9ad3","order_items.order_items_product_id_fkey":"4b3b82bfa0607d8da9f5258ee162fe35","order_items.order_items_qty_check":"e73560bdd920a913170c7df6f69926e4","order_status_history.order_status_history_actor_fkey":"89dec1f8bb1d8157b75f0a1bd7095dc4","order_status_history.order_status_history_order_id_fkey":"25aa7307969164af40ae7aa4a4b0d54e","order_status_history.order_status_history_pkey":"4c6419b3704337bbfe50f018842a9ad3","orders.order_tier_requires_account":"24af8d2c3b56901748395eb888e63fe7","orders.orders_advisor_id_fkey":"a8792ce1cb8867e74e071a28588b3154","orders.orders_customer_type_check":"fdb8a839313750cb040b8d51edee13f2","orders.orders_lead_id_fkey":"4a8fbe32fadec6c2dab8761f34102690","orders.orders_number_key":"9a4cea60d1d80bf918ebd3ab4543a2db","orders.orders_payment_verified_by_fkey":"ca42907cd746fca6e47244e0928b2cc5","orders.orders_pkey":"4c6419b3704337bbfe50f018842a9ad3","orders.orders_trade_account_id_fkey":"8d7e41d4db4c57d85489ac3016b13c6a","orders.orders_whatsapp_channel_check":"bdc12053fd9a0f61482b5de8fc6f4b7b","orders.paid_requires_verification":"efa491998b683bd4f52df11efb5ac98c","outbound_messages.outbound_messages_channel_check":"c03415370f8e6eceaf0f2513a4616009","outbound_messages.outbound_messages_pkey":"4c6419b3704337bbfe50f018842a9ad3","outbound_messages.outbound_messages_status_check":"818dd7c327095d6de8c841287bb0d939","product_categories.product_categories_parent_id_fkey":"de6aaecff4b5ba3439f937498960a726","product_categories.product_categories_pkey":"4c6419b3704337bbfe50f018842a9ad3","product_categories.product_categories_slug_key":"687397275d0e852fb2a4b50394adffee","product_prices.product_prices_pkey":"26365c828cd65ec79eaaee5d1032092e","product_prices.product_prices_price_check":"1ccdb6e1381064188ed2c9691b61eb1a","product_prices.product_prices_product_id_fkey":"a8022d13a0749189c857e5b6c1733374","product_prices.product_prices_promo_price_check":"1431b3a0b63a0ea07cd1ec2f94aae95f","product_relations.product_relations_kind_check":"9aae884971c649febc1c7123a7a215c7","product_relations.product_relations_pkey":"d51cd5c443794d4e3e3301ecdbfb7dfc","product_relations.product_relations_product_id_fkey":"a8022d13a0749189c857e5b6c1733374","product_relations.product_relations_related_id_fkey":"ceea29a1879d01cb663277a9af0a00db","products.no_placeholder_published":"b07ebbfcde1483dbce2c89be06edc287","products.products_availability_check":"2987578fa7a884887228ee86f2210950","products.products_brand_id_fkey":"114b1a8bf4e770ce4ca847532476101a","products.products_category_id_fkey":"840dc423c51823c85b9de983e0adc6fb","products.products_datasheet_fkey":"bf4b8696a1782417d2f814d1b04c2972","products.products_pkey":"4c6419b3704337bbfe50f018842a9ad3","products.products_sku_key":"ecdd4fdb7ec81683b7b4c1c51fa77b95","products.products_slug_key":"687397275d0e852fb2a4b50394adffee","profiles.profiles_email_key":"cb128631a72269d9e93b234b2814eb06","profiles.profiles_id_fkey":"0061c9fb3a9abcf2edbcd4a42467a9c3","profiles.profiles_pkey":"4c6419b3704337bbfe50f018842a9ad3","project_media.project_media_media_id_fkey":"5255903e13630676c2d632220383f148","project_media.project_media_pkey":"4c6419b3704337bbfe50f018842a9ad3","project_media.project_media_project_id_fkey":"07f3414b4de8691ee7edea30c01f758f","project_media.project_media_role_check":"32cdce866bae56a3f897df96595bc21d","projects.client_authorized_needs_name":"54d1230c577966d37e1d2bf9aca0019a","projects.coords_in_ecuador":"6174b155797ed2261d4770d543509260","projects.location_authorized_needs_coords":"0b4b9ef8d43f6b184bf5d0196e656740","projects.project_figures_non_negative":"149feadf6ab73d86a6832243b25ee11c","projects.projects_pkey":"4c6419b3704337bbfe50f018842a9ad3","projects.projects_slug_key":"687397275d0e852fb2a4b50394adffee","projects.testimonial_verified_needs_text":"c040a21079d9b9eaf60bd35fcd9bce66","rate_limits.rate_limits_pkey":"b02f68067eac2754b87f6a92a3a408f8","seo_meta.seo_meta_og_image_fkey":"1df5983d0147c535126fd9fc0fb9f80b","seo_meta.seo_meta_pkey":"cd77a62c835b4f0a513964b5bc5a556c","services.services_cover_fkey":"3d3f6673ea90ed02340b59bd575eaccf","services.services_pkey":"4c6419b3704337bbfe50f018842a9ad3","services.services_slug_key":"687397275d0e852fb2a4b50394adffee","site_settings.site_settings_pkey":"729d3ed6c85722f863da384d2313331e","site_settings.site_settings_updated_by_fkey":"6b2389851e605ef82eda03be78e24af2","solar_resource_cache.solar_cache_months":"585b4f5b0e22f6b405cf169ed2448288","solar_resource_cache.solar_cache_poa_months":"30a929b5922c64594b53d94705417208","solar_resource_cache.solar_cache_source":"40ff52fdfa4d37e13a69a64d5e53af7f","solar_resource_cache.solar_resource_cache_pkey":"16544699c506d9d838c01494f136b3f3","solar_studies.solar_studies_code_key":"62cc54e4d671b4dc6829956b3bc420bd","solar_studies.solar_studies_lead_id_fkey":"78b43fed76b672be1f353a01e4ef1f75","solar_studies.solar_studies_mode_check":"b2462d4ec4c332edcb39fa11c0952567","solar_studies.solar_studies_pkey":"4c6419b3704337bbfe50f018842a9ad3","solar_studies.solar_studies_tariff_id_fkey":"b86f0b6b8cca8183129cb0b69641b610","tariffs.tariffs_pkey":"4c6419b3704337bbfe50f018842a9ad3","tariffs.tariffs_voltage_level_check":"b8697795024fcfb86f3e3244fb335a2c","trade_accounts.trade_accounts_approved_by_fkey":"2c8b284febaf8ced965f2c9289223c3f","trade_accounts.trade_accounts_lead_id_fkey":"78b43fed76b672be1f353a01e4ef1f75","trade_accounts.trade_accounts_pkey":"4c6419b3704337bbfe50f018842a9ad3","trade_accounts.trade_accounts_tier_check":"d0503d6270f7ac39b1dd924fc7d171c5","trade_accounts.trade_accounts_user_id_fkey":"85d8b2f5f0c0f6b4dcb854efb61a8cb1","trade_accounts.trade_accounts_user_id_key":"180ab7ada944bc4434863ec0e09cc727","trade_accounts.trade_approved_complete":"372994345a88c63f9505641472fd8cc8","trade_accounts.trade_approved_mirror":"56b1c1b852b28469c74192582ecb66ca","trade_accounts.trade_email_required":"a52af7dbf96df06837d6f79eb640a8e4","trade_accounts.trade_ruc_format":"e06ae9f1f9368e3f7f2591250f7377a4","trade_accounts.trade_status_valid":"2e5b7bd19a7cecf4fbdc907eccf4ab7d"},
  "storage_rls": {"objects":"rls=true"},
  "tablas": {"audit_log":"r | rls=true | anon=siud | columnas=bff4d69bca3c508c86b577851f650f2c","bill_uploads":"r | rls=true | anon=siud | columnas=081ebb8f0309b2346e40391c6e75bb62","blog_posts":"r | rls=true | anon=siud | columnas=93636f5a325057efbdb015a6595cb81a","brand_assets":"r | rls=true | anon=siud | columnas=20b5771c6d25cb3d52603f294fa0738f","brands":"r | rls=true | anon=iud | columnas=1a3edc43342b1b1d1e7721470a4efe41","brands_public":"v | rls=false | anon=siud | columnas=5f5c1e55029c7424035b6e974ef69cb2","calc_params":"r | rls=true | anon=siud | columnas=95909d5559c4fd0c7a71b4b5e6ecd381","company_stats":"r | rls=true | anon=siud | columnas=272502aa4292db068981a862912246ba","consents":"r | rls=true | anon=siud | columnas=d5eb297ece2d51342bb8cf50faa8989a","content_blocks":"r | rls=true | anon=siud | columnas=69ca70bfc26071695a6b892470c844f4","cron_runs":"r | rls=true | anon=siud | columnas=fc7a4a1e58fbfaf014ded5a650102e19","events":"r | rls=true | anon=siud | columnas=6b1fe61b93db8dff4ac041fc6f76360c","industrial_documents":"r | rls=true | anon=siud | columnas=456cb7cc5577248844542cb158d93cc0","industrial_requests":"r | rls=true | anon=siud | columnas=8fe0de89c87aab4e2fb4002f49a15043","lead_activities":"r | rls=true | anon=siud | columnas=e7a5c3313454bceeb9676e3f7d22af0e","leads":"r | rls=true | anon=siud | columnas=e0e11c45b32b6b177a4ed281d44ca837","media":"r | rls=true | anon=siud | columnas=f0216fd70a967a83071dc172ce1d3031","order_items":"r | rls=true | anon=siud | columnas=a7d178657bb4a38b6b4fd4c8708b0ae8","order_status_history":"r | rls=true | anon=siud | columnas=85b4214a0d6d7ed795721fb56f649399","orders":"r | rls=true | anon=siud | columnas=29c56bc6bbd5423d7a6be7c68cc31d46","outbound_messages":"r | rls=true | anon=siud | columnas=d5171e90be4a8ee9cbf5af318ed57bab","product_categories":"r | rls=true | anon=siud | columnas=141946508c2872b9781dd9e9cb2d10db","product_prices":"r | rls=true | anon=siud | columnas=946d092e2721432a62b9f9de4d05bd02","product_relations":"r | rls=true | anon=siud | columnas=aa726fb97a20626de870f6afab0ebb40","products":"r | rls=true | anon=siud | columnas=f709d2fd0278b72d76ea2b501ca185a5","profiles":"r | rls=true | anon=siud | columnas=49b79b29d5c60e0d2fc0d22a0a477b13","project_media":"r | rls=true | anon=siud | columnas=c9275e58a6633bc214c8acf99ee055d7","projects":"r | rls=true | anon=iud | columnas=a871a677001e04e3b33339622277d4bc","projects_public":"v | rls=false | anon=siud | columnas=8480b6bab042eb3c8018a787703e63e0","rate_limits":"r | rls=true | anon=siud | columnas=6fc3f7363e6dd8e3f63995b70834762f","seo_meta":"r | rls=true | anon=siud | columnas=5f63f70507032ebc965e8c494ddfa21d","services":"r | rls=true | anon=siud | columnas=1e34a3f07508af50b5ef9bf0e5b16758","site_settings":"r | rls=true | anon=siud | columnas=20b5dd3ee91e0ef24c06e7b7602394b5","solar_resource_cache":"r | rls=true | anon=siud | columnas=2702f1bf7aa9b78f0e7f398803613386","solar_studies":"r | rls=true | anon=siud | columnas=f2b0a376f347c36712fb74e55eaae669","tariffs":"r | rls=true | anon=siud | columnas=635ce82a88cbae10680926e2358177d3","trade_accounts":"r | rls=true | anon=siud | columnas=c6165ad3488fae5d9bd58daf2c91b739"},
  "tipos": {"app_role":"superadmin, gerencia, marketing, ventas, ingenieria, compras","lead_source":"calculadora, tienda, contacto, cotizacion, catalogo, financiamiento, capacitacion, campana, servicio, cuenta_comercial, cotizacion_industrial","lead_stage":"nuevo, contactado, calificado, visita_tecnica, cotizacion_enviada, negociacion, ganado, perdido","order_status":"nuevo, pendiente_contacto, contactado, cotizado, confirmado, pagado, en_preparacion, despachado, entregado, cancelado","price_tier":"final, instalador, distribuidor","project_status":"en_desarrollo, en_construccion, operativo, finalizado","segment":"residencial, comercial, industrial"}
}'::jsonb as j),
actual as (select jsonb_build_object(
    'tablas', (select jsonb_object_agg(c.relname, concat_ws(' | ', c.relkind, 'rls=' || c.relrowsecurity,
        'anon=' || concat_ws('', case when has_table_privilege('anon', c.oid, 'select') then 's' end, case when has_table_privilege('anon', c.oid, 'insert') then 'i' end, case when has_table_privilege('anon', c.oid, 'update') then 'u' end, case when has_table_privilege('anon', c.oid, 'delete') then 'd' end),
        'columnas=' || md5(coalesce((select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' not null' else '' end, ', ' order by a.attnum)
          from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped), ''))))
      from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'v')),
    'politicas', (select jsonb_object_agg(schemaname || '.' || tablename || '.' || policyname, md5(concat_ws(' | ', permissive, cmd, roles::text, qual, with_check)))
      from pg_policies where schemaname in ('public', 'storage')),
    'funciones', (select jsonb_object_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', md5(replace(pg_get_functiondef(p.oid), chr(13) || chr(10), chr(10)))
        || ' | propietario=' || pg_get_userbyid(p.proowner)
        || ' | ejecutan=' || concat_ws(',',
          case when exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') then 'PUBLIC' end,
          case when has_function_privilege('anon', p.oid, 'execute') then 'anon' end,
          case when has_function_privilege('authenticated', p.oid, 'execute') then 'authenticated' end,
          case when has_function_privilege('service_role', p.oid, 'execute') then 'service_role' end)) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prokind in ('f', 'p')
        and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')),
    'disparadores', (select jsonb_object_agg(c.relname || '.' || t.tgname, md5(pg_get_triggerdef(t.oid)))
      from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and not t.tgisinternal),
    'restricciones', (select jsonb_object_agg(c.relname || '.' || k.conname, md5(pg_get_constraintdef(k.oid)))
      from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public'),
    'indices', (select jsonb_object_agg(i.relname, md5(pg_get_indexdef(i.oid)))
      from pg_index x join pg_class i on i.oid = x.indexrelid join pg_namespace n on n.oid = i.relnamespace where n.nspname = 'public'),
    'tipos', (select jsonb_object_agg(t.typname, (select string_agg(e.enumlabel, ', ' order by e.enumsortorder) from pg_enum e where e.enumtypid = t.oid))
      from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typtype = 'e'),
    'buckets', (select jsonb_object_agg(id, concat_ws(' | ', 'publico=' || public, 'limite=' || coalesce(file_size_limit::text, 'sin límite'), 'tipos=' || coalesce(allowed_mime_types::text, 'todos')))
      from storage.buckets),
    'storage_rls', (select jsonb_build_object('objects', 'rls=' || relrowsecurity) from pg_class where oid = 'storage.objects'::regclass)
  ) as j),
categorias(orden, clave, nombre) as (values
  (10, 'tablas', 'Tablas y vistas (37): columnas, RLS activada y permisos de anon'),
  (11, 'politicas', 'Políticas RLS (public y storage)'),
  (12, 'funciones', 'Funciones y permisos de ejecución'),
  (13, 'disparadores', 'Disparadores (auditoría, pagos, historial)'),
  (14, 'restricciones', 'Restricciones (claves, únicos y CHECK)'),
  (15, 'indices', 'Índices'),
  (16, 'tipos', 'Tipos enumerados'),
  (20, 'buckets', 'Buckets: público/privado, límite de tamaño y tipos de archivo'),
  (21, 'storage_rls', 'RLS activada en storage.objects')),
-- Lo que Supabase Cloud agrega por su cuenta (opcionales) se acepta SOLO si es idéntico a la versión revisada.
diferencias as (
  select c.orden, c.nombre,
    (select string_agg(k, ', ' order by k) from jsonb_object_keys(e.j -> c.clave) k where not coalesce(a.j -> c.clave, '{}') ? k) as faltan,
    (select string_agg(k, ', ' order by k) from jsonb_object_keys(coalesce(a.j -> c.clave, '{}')) k
      where not (e.j -> c.clave) ? k and not coalesce(e.j -> 'opcionales' -> c.clave, '{}') ? k) as sobran,
    (select string_agg(k, ', ' order by k) from jsonb_object_keys(coalesce(a.j -> c.clave, '{}')) k
      where (e.j -> c.clave ? k and a.j -> c.clave ->> k <> e.j -> c.clave ->> k)
         or (not (e.j -> c.clave) ? k and coalesce(e.j -> 'opcionales' -> c.clave, '{}') ? k and a.j -> c.clave ->> k <> e.j -> 'opcionales' -> c.clave ->> k)) as distintas,
    (select string_agg(k, ', ' order by k) from jsonb_object_keys(coalesce(a.j -> c.clave, '{}')) k
      where not (e.j -> c.clave) ? k and a.j -> c.clave ->> k = e.j -> 'opcionales' -> c.clave ->> k) as de_supabase
  from categorias c, esperado e, actual a),
definer_publicas as (
  select string_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', ', ' order by p.proname) as lista
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prokind in ('f', 'p')
        and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e') and p.prosecdef and p.prorettype not in ('trigger'::regtype, 'event_trigger'::regtype)
    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))
    and p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' not in ('current_role_is(roles app_role[])')),
migraciones as (
  select count(*) filter (where version in ('0001', '0002', '0003', '0004', '0005', '0006', '0007', '0008', '0009', '0010', '0011', '0012', '0013')) as n
  from supabase_migrations.schema_migrations),
supers as (
  select p.email::text as email, u.email_confirmed_at is not null as confirmado, u.banned_until is not null and u.banned_until > now() as bloqueado
  from public.profiles p left join auth.users u on u.id = p.id where p.role = 'superadmin' and p.active),
checks(orden, area, comprobacion, estado, detalle) as (
  select 1, 'Migraciones', 'Migraciones 0001–0013 registradas', case when n = 13 then '✓' else '✗' end,
    n || ' de 13 en supabase_migrations.schema_migrations' from migraciones
  union all
  select orden, case when orden < 20 then 'Esquema' else 'Almacenamiento' end, nombre,
    case when faltan is null and sobran is null and distintas is null then '✓' else '✗' end,
    coalesce(nullif(concat_ws(' · ', 'faltan: ' || faltan, 'sobran: ' || sobran, 'distintas de lo probado: ' || distintas), ''), 'idéntico a la base probada')
      || coalesce(' · de Supabase, idéntica a la versión revisada: ' || de_supabase, '')
  from diferencias
  union all
  select 22, 'Seguridad', 'RLS automática de Supabase en tablas nuevas (ensure_rls)',
    case when (a.j -> 'funciones' ? 'rls_auto_enable()') is false then '✓'
         when (select e.evtevent || ' | ' || e.evtfoid::regprocedure::text || ' | activo=' || (e.evtenabled::text <> 'D')
        || ' | ' || coalesce(array_to_string(e.evttags, ', '), 'todas') || ' | propietario=' || pg_get_userbyid(e.evtowner)
      from pg_event_trigger e where e.evtname = 'ensure_rls') = e.j -> 'opcionales' ->> 'ensure_rls' then '✓' else '✗' end,
    case when (a.j -> 'funciones' ? 'rls_auto_enable()') is false then 'no instalada en este proyecto (es opcional; las migraciones ya activan RLS en cada tabla)'
         when (select e.evtevent || ' | ' || e.evtfoid::regprocedure::text || ' | activo=' || (e.evtenabled::text <> 'D')
        || ' | ' || coalesce(array_to_string(e.evttags, ', '), 'todas') || ' | propietario=' || pg_get_userbyid(e.evtowner)
      from pg_event_trigger e where e.evtname = 'ensure_rls') = e.j -> 'opcionales' ->> 'ensure_rls' then 'activa: ' || (select e.evtevent || ' | ' || e.evtfoid::regprocedure::text || ' | activo=' || (e.evtenabled::text <> 'D')
        || ' | ' || coalesce(array_to_string(e.evttags, ', '), 'todas') || ' | propietario=' || pg_get_userbyid(e.evtowner)
      from pg_event_trigger e where e.evtname = 'ensure_rls')
         else 'distinta de la revisada: ' || coalesce((select e.evtevent || ' | ' || e.evtfoid::regprocedure::text || ' | activo=' || (e.evtenabled::text <> 'D')
        || ' | ' || coalesce(array_to_string(e.evttags, ', '), 'todas') || ' | propietario=' || pg_get_userbyid(e.evtowner)
      from pg_event_trigger e where e.evtname = 'ensure_rls'), 'rls_auto_enable() existe pero el disparador ensure_rls no') end
  from esperado e, actual a
  union all
  select 30, 'Seguridad', 'Visitantes (anon) y usuarios sin perfil no ven datos privados',
    case when current_setting('ese.verif_visitantes', true) = 'ok' then '✓' else '✗' end,
    case when current_setting('ese.verif_visitantes', true) = 'ok' then '18 tablas privadas, avisos internos, precios de nivel, archivos privados y 6 funciones del servidor'
      else current_setting('ese.verif_visitantes', true) end
  union all
  select 31, 'Seguridad', 'Funciones SECURITY DEFINER invocables desde la API pública',
    case when lista is null then '✓' else '✗' end,
    coalesce('anon o authenticated pueden ejecutar: ' || lista, 'solo current_role_is(roles app_role[]) (la evalúan las políticas RLS)')
  from definer_publicas
  union all
  select 32, 'Seguridad', 'anon y authenticated no pueden crear objetos en public',
    case when has_schema_privilege('anon', 'public', 'create') or has_schema_privilege('authenticated', 'public', 'create') then '✗' else '✓' end,
    case when has_schema_privilege('anon', 'public', 'create') or has_schema_privilege('authenticated', 'public', 'create')
      then 'tienen CREATE en el esquema public: revócalo' else 'sin CREATE en el esquema public' end
  union all
  select 40, 'Autenticación', 'Superadministrador activo con usuario confirmado',
    case when exists (select 1 from supers where confirmado and not bloqueado) then '✓' else '✗' end,
    coalesce((select string_agg(email || case when not confirmado then ' (sin confirmar)' when bloqueado then ' (bloqueado)' else '' end, ', ') from supers),
      'ninguno: crea el usuario en Authentication → Users y ejecuta 03_SUPERADMINISTRADOR.sql')
  union all
  select 41, 'Autenticación', 'Usuarios de Auth sin perfil en el panel',
    case when n = 0 then '✓' else '!' end,
    case when n = 0 then 'ninguno' else n || ' usuario(s) sin perfil: si no los creaste tú, revisa que los registros públicos estén desactivados' end
  from (select count(*) n from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id) and not exists (select 1 from public.trade_accounts t where t.user_id = u.id)) x
  union all
  select 50, 'Datos iniciales', 'Un juego de parámetros de cálculo activo',
    case when count(*) = 1 then case when bool_or(is_placeholder) then '!' else '✓' end else '✗' end,
    case when count(*) <> 1 then count(*) || ' activos: debe haber exactamente 1 (ejecuta 02)'
      when bool_or(is_placeholder) then 'PROVISIONALES: Gerencia debe validarlos en /admin/parametros' else 'validados' end
  from public.calc_params where active
  union all
  select 51, 'Datos iniciales', 'Tarifa activa para residencial, comercial e industrial',
    case when count(distinct segment) filter (where segment in ('residencial', 'comercial', 'industrial')) < 3 then '✗' when bool_or(is_placeholder) then '!' else '✓' end,
    case when count(distinct segment) filter (where segment in ('residencial', 'comercial', 'industrial')) < 3 then 'faltan segmentos (ejecuta 02)'
      when bool_or(is_placeholder) then count(*) || ' tarifas PROVISIONALES: Ingeniería debe cargar el pliego ARCONEL en /admin/tarifas' else count(*) || ' tarifas' end
  from public.tariffs where active
  union all
  select 52, 'Datos iniciales', 'Categorías de la tienda', case when count(*) >= 16 then '✓' else '✗' end, count(*) || ' categorías' from public.product_categories
  union all
  select 53, 'Datos iniciales', 'Marcas: ninguna publicada sin revisión', case when count(*) filter (where published) = 0 then '✓' else '!' end,
    count(*) || ' cargadas · ' || count(*) filter (where published) || ' publicada(s)' from public.brands
  union all
  select 54, 'Datos iniciales', 'Indicadores de portada sin verificar ocultos', case when count(*) filter (where verified and coalesce(source_note, '') = '') = 0 then '✓' else '✗' end,
    count(*) filter (where verified) || ' de ' || count(*) || ' verificados (solo esos se muestran)' from public.company_stats
  union all
  select 55, 'Datos iniciales', 'Proyectos: ninguno publicado sin autorización', case when count(*) filter (where published) = 0 then '✓' else '!' end,
    count(*) || ' fichas · ' || count(*) filter (where published) || ' publicada(s)' from public.projects
  union all
  select 56, 'Datos iniciales', 'Sin leads ni pedidos de prueba',
    case when (select count(*) from public.leads) + (select count(*) from public.orders) = 0 then '✓' else '!' end,
    (select count(*) from public.leads) || ' lead(s) · ' || (select count(*) from public.orders) || ' pedido(s)'
)
select 0 as "#", 'RESUMEN' as area,
  case when count(*) filter (where estado = '✗') = 0 then 'Lista para el primer despliegue' else 'Hay problemas: corrige las filas ✗' end as comprobacion,
  case when count(*) filter (where estado = '✗') = 0 then '✓' else '✗' end as estado,
  count(*) filter (where estado = '✓') || ' correctas · ' || count(*) filter (where estado = '✗') || ' con problema · ' || count(*) filter (where estado = '!') || ' aviso(s)' as detalle
from checks
union all
select orden, area, comprobacion, estado, detalle from checks
order by 1;
