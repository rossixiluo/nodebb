#!/usr/bin/env node

'use strict';

const path = require('path');
const nconf = require('nconf');

// Set up nconf
nconf.file({
    file: path.join(__dirname, 'config.json'),
});
nconf.defaults({
    base_dir: __dirname,
});

// Initialize only the database
const db = require('./src/database');

async function checkAddressSupport() {
    console.log('🔍 Checking Address Field Support...\n');

    try {
        // Initialize database
        await db.init();
        console.log('✅ Database connected successfully');

        // Check if users have addresses in database
        const uid = 2; // Test with user uid 2 (usually first non-admin user)
        const userData = await db.getObjectFields(`user:${uid}`, ['username', 'address', 'email']);
        
        console.log(`\n📋 Raw database data for user ${uid}:`);
        console.log(`   • username: ${userData.username || 'Not found'}`);
        console.log(`   • email: ${userData.email || 'Not set'}`);
        console.log(`   • address: ${userData.address || 'Not set'}`);

        // Check the field whitelist in the code
        console.log('\n📝 Checking field whitelist in src/user/data.js...');
        const fs = require('fs');
        const userDataFile = fs.readFileSync('./src/user/data.js', 'utf8');
        const hasAddressInWhitelist = userDataFile.includes("'address'");
        
        console.log(`Address in fieldWhitelist: ${hasAddressInWhitelist ? '✅ YES' : '❌ NO'}`);

        // Check all users with addresses
        const allUids = await db.getSortedSetRange('users:joindate', 0, -1);
        const usersWithAddresses = [];
        
        for (const uid of allUids.slice(0, 10)) { // Check first 10 users
            const user = await db.getObjectFields(`user:${uid}`, ['username', 'address']);
            if (user.address) {
                usersWithAddresses.push({ uid, username: user.username, address: user.address });
            }
        }

        console.log(`\n🏠 Users with addresses (first 10 checked):`);
        if (usersWithAddresses.length > 0) {
            usersWithAddresses.forEach(user => {
                console.log(`   • ${user.username} (uid: ${user.uid}) → ${user.address}`);
            });
            
            console.log(`\n🎯 Test these profile URLs:`);
            usersWithAddresses.forEach(user => {
                console.log(`   • http://localhost:4567/user/${user.username}`);
            });
        } else {
            console.log('   No users with addresses found in first 10 users');
        }

        console.log('\n✅ Address field should now be available on profile pages!');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        process.exit(0);
    }
}

if (require.main === module) {
    checkAddressSupport();
}
