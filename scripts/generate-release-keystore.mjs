#!/usr/bin/env node
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const outputDir = path.join(os.homedir(), '.cocoon-signing');
const keystorePath = path.join(outputDir, 'cocoon-release.jks');
const alias = 'cocoon_release_key';

if (fs.existsSync(keystorePath)) {
  console.error(`Refusing to overwrite existing keystore at ${keystorePath}.`);
  console.error('Back up or move that file if you intentionally want a new release key.');
  process.exit(1);
}

fs.mkdirSync(outputDir, { recursive: true, mode: 0o700 });

const password = crypto.randomBytes(24).toString('base64url');

try {
  execFileSync(
    'keytool',
    [
      '-genkeypair',
      '-v',
      '-storetype',
      'PKCS12',
      '-keystore',
      keystorePath,
      '-alias',
      alias,
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '10000',
      '-storepass',
      password,
      '-keypass',
      password,
      '-dname',
      'CN=Cocoon Finance, OU=Mobile Release, O=Cocoon, L=San Francisco, S=CA, C=US'
    ],
    { stdio: 'inherit' }
  );
} catch (err) {
  console.error('Failed to invoke keytool. Ensure a JDK (keytool) is installed and on your PATH.');
  process.exit(1);
}

const keystoreBase64 = fs.readFileSync(keystorePath).toString('base64');

console.log('\nRelease keystore generated OUTSIDE the repository:');
console.log(`  Path: ${keystorePath}\n`);
console.log('Add these 4 GitHub Repository Secrets (Settings -> Secrets and variables -> Actions):');
console.log(`1) ANDROID_RELEASE_KEYSTORE_BASE64\n${keystoreBase64}\n`);
console.log(`2) ANDROID_RELEASE_KEYSTORE_PASSWORD\n${password}\n`);
console.log(`3) ANDROID_RELEASE_KEY_ALIAS\n${alias}\n`);
console.log(`4) ANDROID_RELEASE_KEY_PASSWORD\n${password}\n`);
console.log('Keep a secure offline copy of this keystore and password. Never commit .keystore/.jks files to Git.');
