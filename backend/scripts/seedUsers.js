/**
 * Run once after creating the schema: `npm run seed`
 * Creates one starter user per role so you can log in and test
 * the role-based dashboards immediately.
 *
 * Passwords come from .env, NOT hardcoded here - keeps real
 * credentials (even dev ones) out of source control.
 * Set SEED_ADMIN_PASSWORD, SEED_MANAGER_PASSWORD, SEED_EMPLOYEE_PASSWORD
 * in your .env before running this, or these fallbacks are used.
 */
const bcrypt = require('bcrypt');
const pool = require('../config/db');
require('dotenv').config();

const SALT_ROUNDS = 10;

const seedUsers = [
    {
        fullName: 'System Admin',
        username: 'admin',
        email: 'vdubey1653+admin@gmail.com',
        password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe_Admin1',
        role: 'Admin'
    },
    {
        fullName: 'Asset Manager One',
        username: 'assetmgr',
        email: 'kunalkatyal30@gmail.com',
        password: process.env.SEED_MANAGER_PASSWORD || 'ChangeMe_Manager1',
        role: 'Asset Manager'
    },
    {
        fullName: 'Employee One',
        username: 'employee1',
        email: 'vdubey1653+employee@gmail.com',
        password: process.env.SEED_EMPLOYEE_PASSWORD || 'ChangeMe_Employee1',
        role: 'Employee'
    }
];

async function seed() {
    try {
        for (const u of seedUsers) {
            const hashed = await bcrypt.hash(u.password, SALT_ROUNDS);
            await pool.query(
                `INSERT INTO Users (FullName, Username, Email, Password, Role, Status)
                 VALUES (?, ?, ?, ?, ?, 'Active')
                 ON DUPLICATE KEY UPDATE FullName = FullName`, // skip if already seeded
                [u.fullName, u.username, u.email, hashed, u.role]
            );
            console.log(`Seeded: ${u.username} (${u.role})`);
        }
        console.log('\nSeeding complete. Log in with the username/password you set in .env');
        console.log('(or the ChangeMe_* defaults if you left them unset - change those immediately).');
        process.exit(0);
    } catch (err) {
        console.error('Seeding failed:', err.message);
        process.exit(1);
    }
}

console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_PORT:', process.env.DB_PORT);
console.log('DB_SSL:', process.env.DB_SSL);

seed();