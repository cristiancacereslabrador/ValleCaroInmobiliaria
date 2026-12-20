import { MigrationInterface, QueryRunner } from 'typeorm';

export class ClearPlaceholderTestimonials1788900000007 implements MigrationInterface {
  name = 'ClearPlaceholderTestimonials1788900000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE \`broker_settings\`
      SET \`testimonials\` = NULL
      WHERE \`testimonials\` LIKE '%Familia M.%'
        AND \`testimonials\` LIKE '%Comerciante R.%'
        AND \`testimonials\` LIKE '%Ana G.%'
    `);
  }

  public async down(): Promise<void> {
    // Intencionalmente vacío: no restaurar testimonios ficticios.
  }
}
