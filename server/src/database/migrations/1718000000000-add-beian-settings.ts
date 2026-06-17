import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBeianSettings1718000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 插入 ICP 备案号设置
    await queryRunner.query(
      `INSERT INTO site_settings (setting_key, setting_value, setting_group, description)
       VALUES ('icpNumber', '', 'copyright', 'ICP 备案号')
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
    );

    // 插入公安备案号设置
    await queryRunner.query(
      `INSERT INTO site_settings (setting_key, setting_value, setting_group, description)
       VALUES ('publicSecurityNumber', '', 'copyright', '公安备案号')
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
    );

    // 插入公安备案链接设置
    await queryRunner.query(
      `INSERT INTO site_settings (setting_key, setting_value, setting_group, description)
       VALUES ('publicSecurityUrl', '', 'copyright', '公安备案查询链接')
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
    );

    // 插入备案图标设置
    await queryRunner.query(
      `INSERT INTO site_settings (setting_key, setting_value, setting_group, description)
       VALUES ('beianIcon', '', 'copyright', '备案图标')
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM site_settings WHERE setting_key IN ('icpNumber', 'publicSecurityNumber', 'publicSecurityUrl', 'beianIcon')`,
    );
  }
}
