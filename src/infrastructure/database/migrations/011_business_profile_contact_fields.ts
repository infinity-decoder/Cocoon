/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DatabaseConnection } from '../types';
import { Migration } from './types';

export const migration011: Migration = {
  version: 11,
  name: '011_business_profile_contact_fields',
  description: 'Additive migration adding owner_name and owner_designation fields to business_profiles for dedicated business profile editing.',
  async up(conn: DatabaseConnection): Promise<void> {
    const columns = await conn.query<{ name: string }>('PRAGMA table_info(business_profiles);');

    if (columns.length > 0) {
      const existingCols = new Set(columns.map(c => String(c.name).toLowerCase()));

      if (!existingCols.has('owner_name')) {
        await conn.execute('ALTER TABLE business_profiles ADD COLUMN owner_name TEXT;');
      }
      if (!existingCols.has('owner_designation')) {
        await conn.execute('ALTER TABLE business_profiles ADD COLUMN owner_designation TEXT;');
      }
    }
  }
};
