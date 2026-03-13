import { SecretsManagerClient, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";
// Fetches required secret values from SecretsManager
export async function getSecret<T extends object | string = string>(
  secretName: string
): Promise<T> {
  const client = new SecretsManagerClient();
  const response = await client.send(
    new GetSecretValueCommand({
      SecretId: secretName,
    }),
  );

  if(!response.SecretString) {
    throw new Error(`GetSecret: failed to fetch secret value from SecretsManager for secretName: ${secretName}`);
  }

  try {
    const parsedSecretItems = JSON.parse(response.SecretString);
    return parsedSecretItems as T;
  } catch (error) {
    // If parsing fails, it's likely a plain string
    return response.SecretString as T;
  }
}