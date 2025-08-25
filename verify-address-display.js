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

// Initialize database
const db = require('./src/database');
const user = require('./src/user');

async function verifyAddressDisplay() {
    console.log('🔍 Verifying Address Display Configuration...\n');

    try {
        // Initialize database
        await db.init();
        console.log('✅ Database connected successfully');

        // Get all users with addresses
        const allUids = await db.getSortedSetRange('users:joindate', 0, -1);
        console.log(`📊 Found ${allUids.length} total users`);

        // Get users who have addresses
        const usersWithAddresses = [];
        for (const uid of allUids) {
            const address = await db.getObjectField(`user:${uid}`, 'address');
            if (address) {
                const username = await db.getObjectField(`user:${uid}`, 'username');
                usersWithAddresses.push({ uid, username, address });
            }
        }

        console.log(`🏠 Found ${usersWithAddresses.length} users with addresses:`);
        usersWithAddresses.forEach(user => {
            console.log(`   • ${user.username} (uid: ${user.uid}) → ${user.address}`);
        });

        // Test user data loading (this is what profile pages use)
        if (usersWithAddresses.length > 0) {
            console.log('\n🧪 Testing User Data Loading...');
            const testUser = usersWithAddresses[0];
            
            // Test getUserData (used by profile controller)
            const userData = await user.getUserData(testUser.uid);
            console.log(`\n📋 getUserData() result for ${testUser.username}:`);
            console.log(`   • uid: ${userData.uid}`);
            console.log(`   • username: ${userData.username}`);
            console.log(`   • email: ${userData.email || 'Not set'}`);
            console.log(`   • address: ${userData.address || 'NOT LOADED!'}`);
            
            if (userData.address) {
                console.log('✅ SUCCESS: Address field is now included in user data!');
            } else {
                console.log('❌ PROBLEM: Address field is still not included in user data');
            }

            // Test getUsersFields specifically for address
            const addressField = await user.getUserField(testUser.uid, 'address');
            console.log(`\n🎯 getUserField('address') result: ${addressField || 'NULL'}`);

            // Test profile page data loading simulation
            console.log('\n🎭 Simulating Profile Page Data Loading...');
            const profileData = await user.getUsersFields([testUser.uid], [
                'uid', 'username', 'email', 'address', 'profileviews', 'reputation'
            ]);
            console.log('Profile fields loaded:');
            Object.keys(profileData[0]).forEach(key => {
                console.log(`   • ${key}: ${profileData[0][key] || 'null'}`);
            });
        } else {
            console.log('\n⚠️  No users with addresses found. Create a user with address to test.');
        }

        // Check if address is in field whitelist
        console.log('\n📝 Checking Field Whitelist...');
        const whitelist = await user.getUserFieldWhitelist();
        const hasAddress = whitelist.includes('address');
        console.log(`Address in whitelist: ${hasAddress ? '✅ YES' : '❌ NO'}`);
        console.log(`Whitelist fields: ${whitelist.join(', ')}`);

        console.log('\n🎉 Verification completed!\n');

        if (usersWithAddresses.length > 0 && usersWithAddresses[0]) {
            const testData = await user.getUserData(usersWithAddresses[0].uid);
            if (testData.address) {
                console.log('🚀 Address display should now work on profile pages!');
                console.log(`👀 Test by visiting: http://localhost:4567/user/${testData.userslug}`);
            } else {
                console.log('🔧 Address field might need cache clearing or NodeBB restart.');
            }
        }

    } catch (error) {
        console.error('❌ Error during verification:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        process.exit(0);
    }
}

if (require.main === module) {
    verifyAddressDisplay();
}
