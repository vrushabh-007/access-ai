package com.unacores.aigateway.security;

/**
 * Abstraction over the secrets store (Vault, KMS, env-based, etc.).
 * Production deployments bind a VaultSecretsManager or similar.
 * The in-memory default is used for development and tests only.
 */
public interface SecretsManager {
    /**
     * Store a secret under the given reference key.
     * @param secretRef  Logical reference/alias for this secret.
     * @param secretValue  The plaintext secret value. Never log this.
     */
    void store(String secretRef, String secretValue);

    /**
     * Retrieve a secret by its reference key.
     * @param secretRef  Logical reference/alias.
     * @return The plaintext secret value, or null if not found.
     */
    String retrieve(String secretRef);

    /**
     * Delete a secret by its reference key.
     */
    void delete(String secretRef);
}
