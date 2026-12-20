import type { MigrationInterface, QueryRunner } from 'typeorm';

export class PerformanceIndexesAndAnalytics1788900000006 implements MigrationInterface {
  name = 'PerformanceIndexesAndAnalytics1788900000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `properties` ADD COLUMN IF NOT EXISTS `view_count` int NOT NULL DEFAULT 0',
    );
    await queryRunner.query(
      'ALTER TABLE `properties` ADD COLUMN IF NOT EXISTS `whatsapp_click_count` int NOT NULL DEFAULT 0',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS `IDX_properties_catalog` ON `properties` (`listing_status`, `operation_type`, `type`, `created_at`)',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS `IDX_properties_price` ON `properties` (`listing_status`, `price`)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS `IDX_properties_price` ON `properties`');
    await queryRunner.query('DROP INDEX IF EXISTS `IDX_properties_catalog` ON `properties`');
    await queryRunner.query('ALTER TABLE `properties` DROP COLUMN IF EXISTS `whatsapp_click_count`');
    await queryRunner.query('ALTER TABLE `properties` DROP COLUMN IF EXISTS `view_count`');
  }
}
