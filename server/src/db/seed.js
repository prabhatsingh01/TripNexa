// Seeds demo content. Usage: npm run seed          (only fills empty tables)
//                             npm run seed -- --force (replaces demo content; keeps enquiries, payments, subscribers, admins)
import bcrypt from 'bcryptjs';
import { migrate } from './migrate.js';
import { banners, destinations, packages, testimonials } from './seedData.js';

const force = process.argv.includes('--force');

async function run() {
  await migrate();
  const { pool, withTransaction } = await import('../config/db.js');
  const { DEFAULT_SETTINGS, saveSettings } = await import('../services/settings.js');

  const { rows } = await pool.query('SELECT count(*)::int AS n FROM destinations');
  if (rows[0].n > 0 && !force) {
    console.log('Content already exists. Run `npm run seed -- --force` to replace demo content.');
  } else {
    await withTransaction(async (c) => {
      if (force) await c.query('TRUNCATE testimonials, banners, packages, destinations RESTART IDENTITY CASCADE');
      const destIds = {};
      for (const d of destinations) {
        const r = await c.query(
          `INSERT INTO destinations (slug, name, country, region, categories, short_description, overview, best_time, attractions,
             things_to_do, travel_info, image, gallery, starting_price, map_query, is_featured, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id`,
          [d.slug, d.name, d.country, d.region, d.categories, d.shortDescription, d.overview, d.bestTime, JSON.stringify(d.attractions),
            JSON.stringify(d.thingsToDo), JSON.stringify(d.travelInfo), d.image, JSON.stringify(d.gallery), d.startingPrice, d.mapQuery,
            Boolean(d.isFeatured), d.sortOrder || 0],
        );
        destIds[d.slug] = r.rows[0].id;
      }
      for (const p of packages) {
        await c.query(
          `INSERT INTO packages (slug, title, destination_id, destination_name, region, categories, duration_days, duration_nights, price,
             original_price, image, gallery, overview, highlights, itinerary, hotels, meals, transport, activities, inclusions, exclusions,
             important_info, visa_info, faqs, is_featured, is_published)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)`,
          [p.slug, p.title, destIds[p.dest], p.destinationName, p.region, p.categories, p.durationDays, p.durationNights, p.price,
            p.originalPrice || null, p.image, JSON.stringify(p.gallery), p.overview, JSON.stringify(p.highlights), JSON.stringify(p.itinerary),
            JSON.stringify(p.hotels), p.meals, p.transport, JSON.stringify(p.activities), JSON.stringify(p.inclusions),
            JSON.stringify(p.exclusions), JSON.stringify(p.importantInfo), p.visaInfo, JSON.stringify(p.faqs), p.isFeatured, p.isPublished],
        );
      }
      for (const t of testimonials) {
        await c.query(
          `INSERT INTO testimonials (name, location, destination, rating, review, image, is_demo, is_published, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [t.name, t.location, t.destination, t.rating, t.review, t.image, t.isDemo, t.isPublished, t.sortOrder],
        );
      }
      for (const b of banners) {
        await c.query(
          `INSERT INTO banners (title, subtitle, image, cta_label, cta_link, placement, sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [b.title, b.subtitle || '', b.image, b.ctaLabel || '', b.ctaLink || '', b.placement, b.sortOrder || 0],
        );
      }
    });
    console.log(`Seeded ${destinations.length} destinations, ${packages.length} packages, ${testimonials.length} demo testimonials and ${banners.length} banners.`);
  }

  const settings = await pool.query("SELECT 1 FROM settings WHERE key = 'site'");
  if (!settings.rowCount) {
    await saveSettings(DEFAULT_SETTINGS);
    console.log('Saved default website settings.');
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  const admins = await pool.query('SELECT count(*)::int AS n FROM admins');
  if (!admins.rows[0].n && ADMIN_EMAIL && ADMIN_PASSWORD) {
    await pool.query('INSERT INTO admins (name, email, password_hash) VALUES ($1, $2, $3)', [
      ADMIN_NAME || 'Admin',
      ADMIN_EMAIL.toLowerCase(),
      await bcrypt.hash(ADMIN_PASSWORD, 12),
    ]);
    console.log(`Created admin account ${ADMIN_EMAIL}. Change the password after first login.`);
  }
  await pool.end();
}

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
