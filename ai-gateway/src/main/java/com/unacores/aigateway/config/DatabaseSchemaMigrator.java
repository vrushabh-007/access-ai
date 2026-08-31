package com.unacores.aigateway.config;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;

/**
 * Ensures required database columns, tables, and indexes exist across restarts and migrations.
 * Automatically adds missing columns to PostgreSQL and H2 databases on startup.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseSchemaMigrator {

    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void migrateSchema() {
        log.info("[DB-MIGRATE] Checking database schema compatibility...");
        try (Connection conn = dataSource.getConnection()) {
            DatabaseMetaData meta = conn.getMetaData();
            String dbProductName = meta.getDatabaseProductName().toLowerCase();
            log.info("[DB-MIGRATE] Connected to database engine: [{}]", dbProductName);

            // Migrate tenant table
            migrateTenantTable(conn);

            // Migrate ai_plugin_instance table
            migratePluginInstanceTable(conn);

            // Migrate ai_usage_log table
            migrateUsageLogTable(conn);

            log.info("[DB-MIGRATE] Database schema verification and migration completed successfully.");
        } catch (Exception ex) {
            log.error("[DB-MIGRATE] Database migration encountered an issue: {}", ex.getMessage(), ex);
        }
    }

    private void migrateTenantTable(Connection conn) {
        try {
            if (!tableExists(conn, "tenant")) {
                log.info("[DB-MIGRATE] 'tenant' table does not exist yet (Hibernate ddl-auto will create it).");
                return;
            }

            // 1. Check & add api_key_lookup_id column
            if (!columnExists(conn, "tenant", "api_key_lookup_id")) {
                log.info("[DB-MIGRATE] Adding missing column 'api_key_lookup_id' to table 'tenant'...");
                jdbcTemplate.execute("ALTER TABLE tenant ADD COLUMN api_key_lookup_id VARCHAR(64)");
            } else {
                try {
                    jdbcTemplate.execute("ALTER TABLE tenant ALTER COLUMN api_key_lookup_id TYPE VARCHAR(64)");
                } catch (Exception e1) {
                    try {
                        jdbcTemplate.execute("ALTER TABLE tenant ALTER COLUMN api_key_lookup_id SET DATA TYPE VARCHAR(64)");
                    } catch (Exception ignored) {}
                }
            }

            // 2. Check & add or widen api_key_prefix column (was previously VARCHAR(8))
            if (!columnExists(conn, "tenant", "api_key_prefix")) {
                log.info("[DB-MIGRATE] Adding missing column 'api_key_prefix' to table 'tenant'...");
                jdbcTemplate.execute("ALTER TABLE tenant ADD COLUMN api_key_prefix VARCHAR(64)");
            } else {
                try {
                    jdbcTemplate.execute("ALTER TABLE tenant ALTER COLUMN api_key_prefix TYPE VARCHAR(64)");
                } catch (Exception e1) {
                    try {
                        jdbcTemplate.execute("ALTER TABLE tenant ALTER COLUMN api_key_prefix SET DATA TYPE VARCHAR(64)");
                    } catch (Exception ignored) {}
                }
            }

            // 3. Backfill any legacy rows that have null api_key_lookup_id
            try {
                jdbcTemplate.execute(
                        "UPDATE tenant SET api_key_lookup_id = CONCAT('tk_', SUBSTRING(REPLACE(CAST(id AS VARCHAR(64)), '-', ''), 1, 12)) " +
                        "WHERE api_key_lookup_id IS NULL");
                jdbcTemplate.execute(
                        "UPDATE tenant SET api_key_prefix = api_key_lookup_id WHERE api_key_prefix IS NULL");
            } catch (Exception ex) {
                log.debug("[DB-MIGRATE] Backfill check: {}", ex.getMessage());
            }

            // 4. Create index on api_key_lookup_id if missing
            try {
                jdbcTemplate.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_lookup_id ON tenant (api_key_lookup_id)");
            } catch (Exception ex) {
                log.debug("[DB-MIGRATE] Unique index creation: {}", ex.getMessage());
            }

        } catch (Exception ex) {
            log.warn("[DB-MIGRATE] Could not alter 'tenant' table: {}", ex.getMessage());
        }
    }

    private void migratePluginInstanceTable(Connection conn) {
        try {
            if (!tableExists(conn, "ai_plugin_instance")) {
                return;
            }

            if (!columnExists(conn, "ai_plugin_instance", "input_price_per_1k")) {
                log.info("[DB-MIGRATE] Adding missing column 'input_price_per_1k' to 'ai_plugin_instance'...");
                jdbcTemplate.execute("ALTER TABLE ai_plugin_instance ADD COLUMN input_price_per_1k NUMERIC(10, 6)");
            }

            if (!columnExists(conn, "ai_plugin_instance", "output_price_per_1k")) {
                log.info("[DB-MIGRATE] Adding missing column 'output_price_per_1k' to 'ai_plugin_instance'...");
                jdbcTemplate.execute("ALTER TABLE ai_plugin_instance ADD COLUMN output_price_per_1k NUMERIC(10, 6)");
            }
        } catch (Exception ex) {
            log.warn("[DB-MIGRATE] Could not alter 'ai_plugin_instance' table: {}", ex.getMessage());
        }
    }

    private void migrateUsageLogTable(Connection conn) {
        try {
            if (!tableExists(conn, "ai_usage_log")) {
                return;
            }

            if (!columnExists(conn, "ai_usage_log", "request_data")) {
                log.info("[DB-MIGRATE] Adding missing column 'request_data' to 'ai_usage_log'...");
                jdbcTemplate.execute("ALTER TABLE ai_usage_log ADD COLUMN request_data TEXT");
            }

            if (!columnExists(conn, "ai_usage_log", "response_data")) {
                log.info("[DB-MIGRATE] Adding missing column 'response_data' to 'ai_usage_log'...");
                jdbcTemplate.execute("ALTER TABLE ai_usage_log ADD COLUMN response_data TEXT");
            }
        } catch (Exception ex) {
            log.warn("[DB-MIGRATE] Could not alter 'ai_usage_log' table: {}", ex.getMessage());
        }
    }

    private boolean tableExists(Connection conn, String tableName) {
        try (ResultSet rs = conn.getMetaData().getTables(null, null, "%", new String[]{"TABLE"})) {
            while (rs.next()) {
                String name = rs.getString("TABLE_NAME");
                if (tableName.equalsIgnoreCase(name)) {
                    return true;
                }
            }
        } catch (Exception ignored) {}
        return false;
    }

    private boolean columnExists(Connection conn, String tableName, String columnName) {
        try (ResultSet rs = conn.getMetaData().getColumns(null, null, "%", "%")) {
            while (rs.next()) {
                String table = rs.getString("TABLE_NAME");
                String column = rs.getString("COLUMN_NAME");
                if (tableName.equalsIgnoreCase(table) && columnName.equalsIgnoreCase(column)) {
                    return true;
                }
            }
        } catch (Exception ignored) {}
        return false;
    }
}
