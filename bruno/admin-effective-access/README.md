# ADMIN-ACCESS-DATA Bruno acceptance

These cases cover AA-AT-01 through AA-AT-04 for `GET /api/v1/auth/access`.
Use a disposable PostgreSQL database with migrations 01-12 applied. Export
`UM_TEST_PASSWORD`, then load the isolated roles, users, and tenant URL mappings
with `psql -X -v ON_ERROR_STOP=1 -f bruno/admin-effective-access/fixture.sql`.
Tenant A is available at `127.0.0.1` and `/tenant-a`; tenant B is available at
`/tenant-b` on `localhost`.

Export `UM_TEST_PASSWORD` for the tenant fixture accounts and
`DAGANTARA_TEST_ADMIN_USERNAME` / `DAGANTARA_TEST_ADMIN_PASSWORD` for the
isolated platform admin. For AA-AT-03, make the backend signing key
`APP_JWT_SECRET_BASE64` available in the Bruno runner process and dot-source
`admin-effective-access/expired-token.ps1` from `bruno/` to create the expired
token environment variable. The base URL in Bruno's `Local` environment must
point to the backend under test.

Run each folder independently from `bruno/`. They use fixture users `aa-manager`,
`aa-member`, `aa-role-target`, and `aa-temporary`; the platform fixture is
`fixture-superadmin`. AA-AT-01 creates a uniquely named platform operator and
role; the other cases create uniquely named tenant roles. Discard the test
database after acceptance.
