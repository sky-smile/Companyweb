import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddAccountLockoutToAdminUsers1777000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('admin_users', [
      new TableColumn({
        name: 'failed_login_attempts',
        type: 'int',
        default: 0,
        comment: '连续登录失败次数',
      }),
      new TableColumn({
        name: 'locked_until',
        type: 'datetime',
        isNullable: true,
        default: null,
        comment: '账户锁定截止时间，NULL 表示未锁定',
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumns('admin_users', ['failed_login_attempts', 'locked_until']);
  }
}
